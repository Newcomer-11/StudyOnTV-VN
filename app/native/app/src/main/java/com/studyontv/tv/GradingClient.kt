package com.studyontv.tv

import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.ConnectException
import java.net.HttpURLConnection
import java.net.InetAddress
import java.net.SocketTimeoutException
import java.net.URL
import java.net.UnknownHostException
import java.util.Locale
import javax.net.ssl.SSLException

/**
 * OpenAI 兼容模型接口的 HTTP 客户端、地址安全校验、错误本地化与 JSON 响应提取。
 */
internal object GradingClient {
    class ApiError(message: String) : Exception(message)

    internal data class ChatReply(val content: String, val finishReason: String, val reasoningChars: Int)

    /** 允许 http 只限局域网 / 本机（本地模型），公网必须 https，避免 API Key 明文经过互联网 */
    fun checkEndpoint(raw: String, localOnly: Boolean = LocalOnlyGuard.enabled): URL {
        val trimmed = raw.trim()
        val url = try { URL(trimmed) } catch (_: Exception) { throw IllegalArgumentException("Vui lòng nhập đầy đủ địa chỉ API, VD: https://api.deepseek.com/v1") }
        require(url.userInfo == null && url.ref == null && url.host.isNotEmpty()) { "Định dạng địa chỉ API không hợp lệ" }
        if (localOnly && !LocalOnlyGuard.isLocalUrl(trimmed)) {
            throw IllegalArgumentException("Bản Local-Only chỉ cho phép kết nối dịch vụ AI cục bộ hoặc mạng LAN (VD: Ollama)")
        }
        require(url.protocol == "https" || (url.protocol == "http" && privateHost(url.host))) { "API công khai phải dùng HTTPS; http chỉ cho phép địa chỉ mạng LAN (VD: Ollama cục bộ)" }
        return url
    }

    fun isPrivateAddress(address: InetAddress): Boolean =
        address.isSiteLocalAddress || address.isLoopbackAddress || address.isLinkLocalAddress

    fun isPrivateAddresses(addresses: Array<InetAddress>): Boolean =
        addresses.isNotEmpty() && addresses.all(::isPrivateAddress)

    fun privateHost(host: String): Boolean = try {
        isPrivateAddresses(InetAddress.getAllByName(host))
    } catch (_: Exception) { false }

    private fun base(raw: String): String =
        raw.trim().trimEnd('/').removeSuffix("/chat/completions").removeSuffix("/models").trimEnd('/')

    fun chatUrl(raw: String): String { checkEndpoint(raw); return base(raw) + "/chat/completions" }
    fun modelsUrl(raw: String): String { checkEndpoint(raw); return base(raw) + "/models" }
    fun hostOf(raw: String): String = try { URL(raw).host ?: "" } catch (_: Exception) { "invalid-url" }

    fun validateTemperature(value: Double): Double {
        require(value.isFinite() && value in 0.0..2.0) { "Giá trị Temperature phải từ 0–2" }
        return value
    }

    /** 仅当上游明确报错不支持对应可选字段或超出上限时才降级重试，实际策略由 `:runtime` 提供。 */
    fun applyRequestFallback(body: JSONObject, error: String?): String? {
        val result = RuntimeManager.withFallback { it.protocols.applyAiRequestFallback(body.toString(), error) } ?: return null
        val updated = JSONObject(result.first)
        val keys = ArrayList<String>()
        body.keys().forEach { keys.add(it) }
        keys.forEach { body.remove(it) }
        updated.keys().forEach { k -> body.put(k, updated.get(k)) }
        return result.second
    }

    fun request(url: String, key: String, body: JSONObject?, timeout: Int = 30000): JSONObject {
        val started = System.currentTimeMillis()
        val host = hostOf(url)
        val method = if (body == null) "GET" else "POST"
        fun elapsed() = System.currentTimeMillis() - started
        LocalOnlyGuard.requireLocalUrl(url, "dịch vụ AI (VD: Ollama cục bộ)")
        val connection = URL(url).openConnection() as HttpURLConnection
        var responded = false
        try {
            connection.requestMethod = method
            connection.connectTimeout = 20000; connection.readTimeout = timeout
            connection.instanceFollowRedirects = false
            connection.setRequestProperty("Content-Type", "application/json")
            connection.setRequestProperty("User-Agent", "StudyOnTV")
            if (key.isNotEmpty()) connection.setRequestProperty("Authorization", "Bearer $key")
            if (body != null) { connection.doOutput = true; connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) } }
            val code = connection.responseCode
            responded = true
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val bytes = stream?.use { input ->
                val out = ByteArrayOutputStream()
                val buf = ByteArray(8192)
                var n: Int
                while (input.read(buf).also { n = it } >= 0) {
                    if (out.size() + n > 2_000_000) {
                        Diag.warn("AI", "$method $host response too large bytes>${out.size()} elapsed=${elapsed()}ms")
                        throw ApiError("Phản hồi quá lớn")
                    }
                    out.write(buf, 0, n)
                }
                out.toByteArray()
            } ?: ByteArray(0)
            val text = String(bytes, Charsets.UTF_8)
            if (code !in 200..299) {
                val detail = extractErrorDetail(text)
                Diag.warn("AI", "$method $host http=$code elapsed=${elapsed()}ms timeout=${timeout}ms detail=${detail.take(120)}")
                throw ApiError(localizeApiError(code, detail))
            }
            Diag.info("AI", "$method $host http=$code elapsed=${elapsed()}ms bytes=${bytes.size}")
            return try { JSONObject(text) } catch (_: Exception) {
                Diag.warn("AI", "$method $host not-json elapsed=${elapsed()}ms")
                throw ApiError("Phản hồi không phải JSON, hãy kiểm tra địa chỉ tương thích OpenAI")
            }
        } catch (e: ApiError) {
            throw e
        } catch (e: UnknownHostException) {
            Diag.warn("AI", "$method $host failed=${e.javaClass.simpleName} elapsed=${elapsed()}ms")
            throw ApiError("Không thể phân giải tên miền, vui lòng kiểm tra mạng hoặc địa chỉ")
        } catch (e: SocketTimeoutException) {
            val connectStage = !responded && e.message.orEmpty().contains("connect", ignoreCase = true)
            Diag.warn("AI", "$method $host failed=${e.javaClass.simpleName} stage=${if (connectStage) "connect" else "read"} elapsed=${elapsed()}ms timeout=${timeout}ms")
            throw ApiError(if (connectStage)
                "Kết nối $host quá thời gian (20 giây), thiết bị có thể không truy cập được địa chỉ này"
            else
                "Đã kết nối $host nhưng không có phản hồi sau ${timeout / 1000} giây, mô hình có thể quá chậm")
        } catch (e: ConnectException) {
            Diag.warn("AI", "$method $host failed=${e.javaClass.simpleName} elapsed=${elapsed()}ms detail=${e.message.orEmpty().take(120)}")
            throw ApiError("Không thể kết nối $host (${e.message?.take(60)})")
        } catch (e: SSLException) {
            Diag.warn("AI", "$method $host failed=${e.javaClass.simpleName} elapsed=${elapsed()}ms detail=${e.message.orEmpty().take(120)}")
            throw ApiError("Bắt tay HTTPS thất bại, hệ thống có thể quá cũ: ${e.message?.take(60)}")
        } catch (e: IOException) {
            Diag.warn("AI", "$method $host failed=${e.javaClass.simpleName} elapsed=${elapsed()}ms detail=${e.message.orEmpty().take(160)}")
            throw e
        } finally { connection.disconnect() }
    }

    fun localizeApiError(code: Int, rawDetail: String?): String =
        RuntimeManager.withFallback { it.protocols.localizeAiError(code, rawDetail) }

    /** 解析 chat/completions 响应正文，识别思考模型耗尽输出预算或长度截断，给出可执行提示。 */
    fun extractChatReply(envelope: JSONObject): ChatReply {
        val choice = envelope.optJSONArray("choices")?.optJSONObject(0)
        val message = choice?.optJSONObject("message")
            ?: throw ApiError("Định dạng phản hồi không phải chat/completions")
        val finishReason = if (choice.isNull("finish_reason")) "" else choice.optString("finish_reason").trim()
        val content = if (message.isNull("content")) "" else message.optString("content").trim()
        val reasoning = listOf("reasoning_content", "reasoning").firstNotNullOfOrNull { key ->
            if (message.isNull(key)) null else message.optString(key).trim().takeIf { it.isNotEmpty() }
        }.orEmpty()
        if (content.isEmpty()) {
            if (finishReason.equals("length", ignoreCase = true) || reasoning.isNotEmpty()) {
                throw ApiError("Mô hình suy luận quá dài nên chưa xuất nội dung câu hỏi; hãy giảm số câu mỗi lần hoặc đổi mô hình khác")
            }
            throw ApiError("Mô hình trả về nội dung rỗng, vui lòng thử lại hoặc đổi mô hình")
        }
        if (finishReason.equals("length", ignoreCase = true) && !hasValidJsonObject(content)) {
            throw ApiError("Đầu ra mô hình bị cắt do giới hạn độ dài khiến JSON không trọn vẹn; hãy giảm số câu mỗi lần")
        }
        return ChatReply(content, finishReason, reasoning.length)
    }

    fun chat(config: JSONObject, messages: JSONArray, maxTokens: Int, timeout: Int = 30000): String {
        val started = System.currentTimeMillis()
        val model = config.optString("model")
        val body = JSONObject().put("model", model).put("messages", messages)
            .put("temperature", validateTemperature(config.optDouble("temperature", 0.0)))
            .put("max_tokens", maxTokens).put("response_format", JSONObject().put("type", "json_object"))
        val url = chatUrl(config.getString("endpoint"))
        val key = config.optString("apiKey")
        var attempt = 0
        var envelope: JSONObject? = null
        while (envelope == null) {
            try {
                envelope = request(url, key, body, timeout)
            } catch (e: ApiError) {
                if (attempt >= 6) throw e
                val fallback = applyRequestFallback(body, e.message) ?: throw e
                attempt++
                Diag.info("AI", "chat ${hostOf(url)} retry#$attempt $fallback model=$model")
            }
        }
        val response = envelope ?: throw ApiError("Mô hình không trả về kết quả")
        val reply = try {
            extractChatReply(response)
        } catch (e: ApiError) {
            Diag.warn("AI", "chat ${hostOf(url)} unusable-reply model=$model elapsed=${System.currentTimeMillis() - started}ms detail=${e.message.orEmpty().take(120)}")
            throw e
        }
        Diag.info(
            "AI",
            "chat ok model=$model elapsed=${System.currentTimeMillis() - started}ms chars=${reply.content.length} reasoning=${reply.reasoningChars} finish=${reply.finishReason.ifEmpty { "none" }} retried=${attempt > 0}"
        )
        return reply.content
    }

    fun extractErrorDetail(text: String): String =
        RuntimeManager.withFallback { it.protocols.extractAiErrorDetail(text) }

    private fun hasValidJsonObject(text: String): Boolean =
        RuntimeManager.withFallback { it.protocols.extractAiJsonObject(text) } != null

    fun extractJson(text: String): JSONObject {
        val raw = RuntimeManager.withFallback { it.protocols.extractAiJsonObject(text) }
        if (raw != null) return JSONObject(raw)
        throw ApiError("Mô hình không trả về đúng JSON yêu cầu: " + text.trim().take(80))
    }

    /** 剔除题目 JSON 里任何内联的 Base64 图片字段，避免数十万字符把文本提示词撑爆。 */
    fun stripInlineQuestionMedia(question: JSONObject): JSONObject {
        val copy = JSONObject(question.toString())
        if (copy.optString("image").startsWith("data:image/", ignoreCase = true)) {
            copy.remove("image")
        }
        copy.optJSONArray("images")?.let { arr ->
            val kept = JSONArray()
            for (i in 0 until arr.length()) {
                val v = arr.optString(i)
                if (!v.startsWith("data:image/", ignoreCase = true)) kept.put(v)
            }
            if (kept.length() == 0) copy.remove("images") else copy.put("images", kept)
        }
        copy.optJSONArray("optionImages")?.let { arr ->
            val kept = JSONArray()
            var anyKept = false
            for (i in 0 until arr.length()) {
                val v = arr.optString(i)
                val clean = if (v.startsWith("data:image/", ignoreCase = true)) "" else v
                if (clean.isNotEmpty()) anyKept = true
                kept.put(clean)
            }
            if (!anyKept) copy.remove("optionImages") else copy.put("optionImages", kept)
        }
        return copy
    }
}

package com.studyontv.runtime

import com.studyontv.host.AiPromptRequest
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale

/** AI 服务商预设、出题提示词、请求降级、错误本地化与 JSON 提取，随 runtime-v* 热更生效。 */
internal object RuntimeAiProtocol {
    private val thinkBlockRe = Regex("(?is)<(think|thinking)\\b[^>]*>.*?</\\1>")
    private val fenceBlockRe = Regex("(?s)```(?:json|JSON)?\\s*(.*?)\\s*```")
    private val maxTokensRangeBracketRe = Regex("""\[\s*\d+\s*,\s*(\d+)\s*]""")
    private val maxTokensCeilingRe = Regex("""(?:<=|at most|maximum(?:\s+allowed)?(?:\s+is)?|less than or equal to|up to|limit(?:\s+of)?|not exceed|exceeds?)\s*(\d+)""")
    private val maxTokensBetweenRe = Regex("""between\s+\d+\s+and\s+(\d+)""")

    fun providersJson(): String = JSONArray().apply {
        fun p(id: String, name: String, base: String, model: String, vision: String = "", note: String = "", keyUrl: String = "") = put(
            JSONObject().put("id", id).put("name", name).put("baseUrl", base).put("model", model)
                .put("visionModel", vision).put("note", note).put("keyUrl", keyUrl)
        )
        p("deepseek", "DeepSeek", "https://api.deepseek.com/v1", "deepseek-flash", "deepseek-flash", "Chi phí thấp, hỗ trợ chữ và ảnh viết tay (bật «Hỗ trợ nhận diện ảnh»)", "https://platform.deepseek.com/api_keys")
        p("dashscope", "Alibaba Cloud (Qwen)", "https://dashscope.aliyuncs.com/compatible-mode/v1", "qwen3.8-flash", "qwen3.8-flash", "", "https://bailian.console.aliyun.com/?apiKey=1")
        p("zhipu", "Zhipu GLM", "https://open.bigmodel.cn/api/paas/v4", "glm-4.7-flash", "glm-4.6v-flash", "Có mô hình miễn phí", "https://open.bigmodel.cn/usercenter/apikeys")
        p("moonshot", "Moonshot Kimi", "https://api.moonshot.cn/v1", "kimi-k3.1-pro", "kimi-k3.1-pro", "", "https://platform.moonshot.cn/console/api-keys")
        p("siliconflow", "SiliconFlow", "https://api.siliconflow.cn/v1", "Qwen/Qwen3-8B", "Qwen/Qwen3-VL-8B-Instruct", "", "https://cloud.siliconflow.cn/account/ak")
        p("volcengine", "Volcengine (Doubao)", "https://ark.cn-beijing.volces.com/api/v3", "doubao-seed-2-1-lite-260915", "doubao-seed-2-1-lite-260915", "Nhập Model ID (VD: doubao-seed-2-1-lite-260915) hoặc Endpoint ID", "https://console.volcengine.com/ark")
        p("openrouter", "OpenRouter", "https://openrouter.ai/api/v1", "openai/gpt-6-luna", "openai/gpt-6-luna", "", "https://openrouter.ai/keys")
        p("openai", "OpenAI", "https://api.openai.com/v1", "gpt-6-luna", "gpt-6-luna", "", "https://platform.openai.com/api-keys")
        p("ollama", "Ollama / LM Studio cục bộ", "http://192.168.1.10:11434/v1", "qwen3:8b", "qwen3-vl:8b", "Máy tính trong mạng LAN, đổi địa chỉ sang IP máy tính đó; không cần API Key")
        p("custom", "Tùy chỉnh (Tương thích OpenAI)", "", "", "")
    }.toString()

    fun generatePrompts(req: AiPromptRequest): Pair<String, String> {
        val labels = mapOf("single" to "Trắc nghiệm 1 đáp án", "multiple" to "Trắc nghiệm nhiều đáp án", "boolean" to "Đúng / Sai", "text" to "Điền khuyết", "subjective" to "Tự luận")
        val system = """Bạn là giáo viên tiểu học/THCS tận tâm, soạn đề bằng tiếng Việt chuẩn xác, dễ hiểu. Chỉ trả về JSON, không kèm Markdown code block, không giải thích thừa.
Định dạng: {"items":[{"type":"single","q":"Nội dung câu hỏi","a":["Đáp án A","Đáp án B"],"k":1,"difficulty":2,"tip":"Giải thích"}]}
type chỉ được là: single (1 đáp án, dùng k là chỉ số đáp án đúng từ 0), multiple (nhiều đáp án, dùng mảng correctIndices), boolean (Đúng/Sai, a cố định ["Đúng","Sai"], k là 0 hoặc 1), text (điền khuyết, dùng mảng answers), subjective (tự luận, dùng modelAnswer và rubric).
Mỗi câu bắt buộc có q, type, difficulty (1-5) và đáp án đầy đủ; giải thích đặt trong tip (nếu không cần thì để chuỗi rỗng). Không dùng thẻ HTML trong đề và lựa chọn.
Với công thức Toán/Lý/Hóa, ưu tiên dùng LaTeX chuẩn (trong dòng $...$, riêng dòng $$...$$, viết hai dấu gạch chéo trong JSON như \\frac{1}{2}); riêng answers của câu điền khuyết vẫn dùng văn bản thuần học sinh gõ được (VD: "1/2", "3")."""
        val weakPrompt = if (req.weakQuestions.isEmpty()) "" else buildString {
            append("\nDưới đây là các câu hỏi bé làm sai gần đây. Hãy xác định đúng kiến thức cốt lõi và lỗi dễ mắc, ")
            append("tạo các câu hỏi BIẾN THỂ CỦNG CỐ cùng dạng kiến thức: tuyệt đối không chép nguyên số hay đề cũ, hãy đổi số/ngữ cảnh hoặc hỏi ngược lại và viết giải thích từng bước ngắn gọn trong tip:\n")
            req.weakQuestions.forEachIndexed { idx, (qText, tipText) ->
                append("${idx + 1}. Câu sai: ").append(qText)
                if (tipText.isNotEmpty()) append(" (Giải thích gốc: ").append(tipText).append(")")
                append('\n')
            }
        }
        val difficultyDesc = if (req.difficulty == "mixed") "trộn từ dễ đến khó" else "${req.difficulty} sao"
        val scopeHint = listOfNotNull(
            req.subject.takeIf { it.isNotEmpty() }?.let { "Môn: $it" },
            req.level.takeIf { it.isNotEmpty() }?.let { "Lớp: $it" }
        ).joinToString(", ")
        val user = "Hãy tạo ${req.count} câu hỏi bằng tiếng Việt, phạm vi: ${req.topic}. " +
            (if (scopeHint.isNotEmpty()) "$scopeHint. " else "") +
            "Dạng câu hỏi: ${req.types.joinToString(", ") { labels[it] ?: it }}. Độ khó: $difficultyDesc. " +
            (if (req.extra.isNotEmpty()) "Yêu cầu thêm: ${req.extra}. " else "") +
            (if (!req.withTip) "Không cần viết giải thích. " else "Mỗi câu kèm giải thích rõ ràng, dễ hiểu. ") +
            weakPrompt +
            "Chỉ trả về JSON."
        return system to user
    }

    private fun isMaxTokensRangeError(lower: String): Boolean =
        ("max_tokens" in lower || "max_completion_tokens" in lower) && listOf(
            "range", "exceed", "maximum", "at most", "less than", "<=", "between",
            "too large", "out of", "limit", "invalid max_tokens", "invalid max_completion_tokens"
        ).any { it in lower }

    private fun nextClampedMaxTokens(lower: String, current: Int): Int? {
        val parsed = listOf(maxTokensRangeBracketRe, maxTokensCeilingRe, maxTokensBetweenRe)
            .firstNotNullOfOrNull { re -> re.find(lower)?.groupValues?.getOrNull(1)?.toIntOrNull() }
        if (parsed != null && parsed in 512 until current) return parsed
        return when {
            current > 8192 -> 8192
            current > 4096 -> 4096
            else -> null
        }
    }

    fun applyRequestFallback(bodyJson: String, error: String?): Pair<String, String>? {
        val message = error.orEmpty()
        if (!message.contains("HTTP 400") && !message.contains("HTTP 422")) return null
        val body = JSONObject(bodyJson)
        val lower = message.lowercase(Locale.US)
        if (isMaxTokensRangeError(lower)) {
            val tokenKey = when {
                body.has("max_tokens") -> "max_tokens"
                body.has("max_completion_tokens") -> "max_completion_tokens"
                else -> null
            } ?: return null
            val clamped = nextClampedMaxTokens(lower, body.optInt(tokenKey, 0)) ?: return null
            body.put(tokenKey, clamped)
            return body.toString() to "clamp $tokenKey → $clamped"
        }
        val reason = when {
            body.has("response_format") && ("response_format" in lower || "json_object" in lower) -> {
                body.remove("response_format"); "without response_format"
            }
            body.has("top_p") && "top_p" in lower -> {
                body.remove("top_p"); "without top_p"
            }
            body.has("max_tokens") && ("max_tokens" in lower || "max_completion_tokens" in lower) -> {
                body.put("max_completion_tokens", body.remove("max_tokens")); "max_tokens → max_completion_tokens"
            }
            else -> return null
        }
        return body.toString() to reason
    }

    fun localizeError(code: Int, rawDetail: String?): String {
        val detail = rawDetail.orEmpty().trim()
        val lower = detail.lowercase(Locale.US)
        return when {
            code == 402 || lower.contains("insufficient balance") || lower.contains("insufficient_quota") || lower.contains("exceeded your current quota") ->
                "Số dư tài khoản AI không đủ, vui lòng nạp thêm rồi thử lại"
            code == 401 || code == 403 || lower.contains("invalid_api_key") || lower.contains("incorrect api key") || lower.contains("authentication fails") ->
                "API Key không hợp lệ hoặc không có quyền truy cập, vui lòng kiểm tra lại"
            code == 404 || lower.contains("model_not_found") || lower.contains("does not exist") ->
                "Địa chỉ API hoặc tên mô hình không tồn tại (HTTP $code), vui lòng kiểm tra URL (VD: /v1) và tên mô hình"
            code == 429 || lower.contains("rate limit") || lower.contains("too many requests") ->
                "Gửi yêu cầu quá nhanh hoặc chạm giới hạn tốc độ, vui lòng thử lại sau"
            code == 400 && (
                (lower.contains("messages.content.type") && lower.contains("'text'")) ||
                    (lower.contains("image_url") && (lower.contains("not support") || lower.contains("unknown variant") || lower.contains("invalid") || lower.contains("非法"))) ||
                    lower.contains("does not support image") ||
                    lower.contains("vision is not supported")
                ) ->
                "Mô hình hiện tại không hỗ trợ nhận diện ảnh; hãy chọn mô hình Vision hoặc tắt «Hỗ trợ ảnh (chấm viết tay)»"
            lower.contains("context length") || lower.contains("maximum context") ||
                (lower.contains("token") && lower.contains("limit") && !lower.contains("max_tokens") && !lower.contains("max_completion_tokens")) ->
                "Nội dung gửi lên quá dài, vượt giới hạn mô hình; vui lòng rút gọn rồi thử lại"
            code in listOf(500, 502, 503, 504) || lower.contains("overloaded") || lower.contains("service unavailable") ->
                "Dịch vụ AI tạm thời bận (HTTP $code), vui lòng thử lại sau"
            else -> "Dịch vụ trả về lỗi (HTTP $code)" + if (detail.isNotEmpty()) ": ${detail.take(120)}" else ""
        }
    }

    private fun JSONObject.nonBlankScalar(key: String): String {
        if (isNull(key)) return ""
        val value = opt(key) ?: return ""
        if (value is JSONObject || value is JSONArray) return ""
        return value.toString().trim()
    }

    fun extractErrorDetail(text: String): String {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return ""
        return try {
            val json = JSONObject(trimmed)
            val errorObj = json.optJSONObject("error")
            errorObj?.nonBlankScalar("message").orEmpty()
                .ifBlank { json.nonBlankScalar("message") }
                .ifBlank { json.nonBlankScalar("error") }
                .ifBlank {
                    errorObj?.let {
                        listOf(it.nonBlankScalar("type"), it.nonBlankScalar("code"))
                            .filter(String::isNotEmpty).distinct().joinToString(": ")
                    }.orEmpty()
                }
                .ifBlank { errorObj?.toString()?.takeIf { it != "{}" }?.take(160).orEmpty() }
                .ifBlank { trimmed.take(160) }
        } catch (_: Exception) {
            trimmed.take(160)
        }
    }

    fun extractJsonObject(text: String): String? {
        val stripped = thinkBlockRe.replace(text, "").trim()
        for (match in fenceBlockRe.findAll(stripped)) {
            findFirstJsonObject(match.groupValues[1])?.let { return it }
        }
        return findFirstJsonObject(stripped)
    }

    private fun findFirstJsonObject(input: String): String? {
        var pos = 0
        while (pos < input.length) {
            val start = input.indexOf('{', pos)
            if (start < 0) return null
            var depth = 0
            var inString = false
            var escaped = false
            var end = -1
            for (i in start until input.length) {
                val c = input[i]
                if (inString) {
                    if (escaped) escaped = false
                    else if (c == '\\') escaped = true
                    else if (c == '"') inString = false
                } else {
                    when (c) {
                        '"' -> inString = true
                        '{' -> depth++
                        '}' -> {
                            depth--
                            if (depth == 0) { end = i; break }
                        }
                    }
                }
            }
            if (end > start) {
                val slice = input.substring(start, end + 1)
                try {
                    JSONObject(slice)
                    return slice
                } catch (_: Exception) { }
            }
            pos = start + 1
        }
        return null
    }
}

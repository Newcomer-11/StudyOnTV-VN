export type IllustrationItem = {
  path: string;
  label: string;
  category: 'animals' | 'fruits' | 'transport' | 'school' | 'nature' | 'letters';
  keywords: string;
};

export const ILLUSTRATION_CATEGORIES = [
  'all',
  'animals',
  'fruits',
  'transport',
  'school',
  'nature',
  'letters',
] as const;

export type IllustrationCategory = (typeof ILLUSTRATION_CATEGORIES)[number];

const TOPIC_ITEMS: IllustrationItem[] = [
  { path: '/assets/img/topics/meo.webp', label: 'Con mèo', category: 'animals', keywords: 'cat meo dong vat' },
  { path: '/assets/img/topics/cho.webp', label: 'Con chó', category: 'animals', keywords: 'dog cho dong vat' },
  { path: '/assets/img/topics/ga.webp', label: 'Con gà', category: 'animals', keywords: 'chicken ga dong vat' },
  { path: '/assets/img/topics/vit.webp', label: 'Con vịt', category: 'animals', keywords: 'duck vit dong vat' },
  { path: '/assets/img/topics/ca.webp', label: 'Con cá', category: 'animals', keywords: 'fish ca dong vat' },
  { path: '/assets/img/topics/heo.webp', label: 'Con heo', category: 'animals', keywords: 'pig heo lon dong vat' },
  { path: '/assets/img/topics/dolphin.svg', label: 'Cá heo', category: 'animals', keywords: 'dolphin ca heo thu' },

  { path: '/assets/img/topics/tao.webp', label: 'Quả táo', category: 'fruits', keywords: 'apple tao trai cay' },
  { path: '/assets/img/topics/chuoi.webp', label: 'Quả chuối', category: 'fruits', keywords: 'banana chuoi trai cay' },
  { path: '/assets/img/topics/cam.webp', label: 'Quả cam', category: 'fruits', keywords: 'orange cam trai cay' },
  { path: '/assets/img/topics/nho.webp', label: 'Chùm nho', category: 'fruits', keywords: 'grape nho trai cay' },
  { path: '/assets/img/topics/dua-hau.webp', label: 'Dưa hấu', category: 'fruits', keywords: 'watermelon dua hau trai cay' },
  { path: '/assets/img/topics/dau-tay.webp', label: 'Dâu tây', category: 'fruits', keywords: 'strawberry dau tay trai cay' },

  { path: '/assets/img/topics/oto.webp', label: 'Ô tô', category: 'transport', keywords: 'car oto xe hoi giao thong' },
  { path: '/assets/img/topics/xe-buyt.webp', label: 'Xe buýt', category: 'transport', keywords: 'bus xe buyt giao thong' },
  { path: '/assets/img/topics/xe-dap.webp', label: 'Xe đạp', category: 'transport', keywords: 'bicycle bike xe dap giao thong' },
  { path: '/assets/img/topics/may-bay.webp', label: 'Máy bay', category: 'transport', keywords: 'airplane plane may bay giao thong' },
  { path: '/assets/img/topics/thuyen.webp', label: 'Thuyền buồm', category: 'transport', keywords: 'boat ship thuyen giao thong' },
  { path: '/assets/img/topics/tau-hoa.webp', label: 'Tàu hỏa', category: 'transport', keywords: 'train tau hoa giao thong' },
  { path: '/assets/img/topics/traffic-light.svg', label: 'Đèn giao thông', category: 'transport', keywords: 'traffic light den do xanh vang' },
  { path: '/assets/img/topics/fire-truck-114.svg', label: 'Xe cứu hỏa', category: 'transport', keywords: 'fire truck 114 cuu hoa' },

  { path: '/assets/img/topics/square-6cm.svg', label: 'Hình vuông 6cm', category: 'school', keywords: 'square hinh vuong chu vi toan' },
  { path: '/assets/img/topics/rect-8x5.svg', label: 'Hình chữ nhật 8×5', category: 'school', keywords: 'rectangle hinh chu nhat dien tich toan' },
  { path: '/assets/img/topics/clock-60m.svg', label: 'Đồng hồ', category: 'school', keywords: 'clock gio phut dong ho toan' },
  { path: '/assets/img/topics/ruler-km.svg', label: 'Thước đo km/m', category: 'school', keywords: 'ruler km met thuoc do toan' },
  { path: '/assets/img/topics/library.svg', label: 'Thư viện sách', category: 'school', keywords: 'library books sach thu vien' },
  { path: '/assets/img/topics/colors-blue.svg', label: 'Màu xanh dương', category: 'school', keywords: 'blue color mau xanh duong' },

  { path: '/assets/img/topics/anh-nang.webp', label: 'Mặt Trời', category: 'nature', keywords: 'sun mat troi nang thien nhien' },
  { path: '/assets/img/topics/mat-trang.webp', label: 'Mặt Trăng', category: 'nature', keywords: 'moon mat trang dem thien nhien' },
  { path: '/assets/img/topics/mua.webp', label: 'Đám mây mưa', category: 'nature', keywords: 'rain cloud mua thien nhien' },
  { path: '/assets/img/topics/set.webp', label: 'Tia sét', category: 'nature', keywords: 'lightning storm set thien nhien' },
  { path: '/assets/img/topics/cay.webp', label: 'Cái cây', category: 'nature', keywords: 'tree cay xanh thien nhien' },
  { path: '/assets/img/topics/nha.webp', label: 'Ngôi nhà', category: 'nature', keywords: 'house home ngoi nha' },
  { path: '/assets/img/topics/solar-system.svg', label: 'Hệ Mặt Trời', category: 'nature', keywords: 'solar system planets hanh tinh khoa hoc' },
  { path: '/assets/img/topics/seasons-4.svg', label: 'Bốn mùa', category: 'nature', keywords: 'seasons bon mua thang nam' },
  { path: '/assets/img/topics/ice-0c.svg', label: 'Nước đá 0°C', category: 'nature', keywords: 'ice freeze dong bang nhiet do khoa hoc' },
  { path: '/assets/img/topics/leaf-photo.svg', label: 'Lá cây quang hợp', category: 'nature', keywords: 'leaf photosynthesis la cay quang hop' },
  { path: '/assets/img/topics/fansipan.svg', label: 'Đỉnh núi cao', category: 'nature', keywords: 'mountain fansipan nui dia ly' },
];

const LETTER_ENTRIES: [string, string, string][] = [
  ['a', 'A · Con cá', 'a ca'], ['aw', 'Ă · Con rắn', 'aw ran'], ['aa', 'Â · Cái ấm', 'aa am'],
  ['b', 'B · Ba lô', 'b ba lo'], ['c', 'C · Cái ca', 'c ca'], ['d', 'D · Đôi dép', 'd dep'],
  ['dd', 'Đ · Đèn lồng', 'dd den long'], ['e', 'E · Em bé', 'e em be'], ['ee', 'Ê · Búp bê', 'ee bup be'],
  ['g', 'G · Gà trống', 'g ga'], ['h', 'H · Hoa hồng', 'h hoa hong'], ['i', 'I · Bút chì', 'i but chi'],
  ['k', 'K · Cái kèn', 'k ken'], ['l', 'L · Chiếc lá', 'l la'], ['m', 'M · Mèo con', 'm meo'],
  ['n', 'N · Nón lá', 'n non la'], ['o', 'O · Con ong', 'o ong'], ['oo', 'Ô · Hộp sữa', 'oo sua'],
  ['ow', 'Ơ · Lá cờ', 'ow co'], ['p', 'P · Phố phường', 'p pho'], ['q', 'Q · Cái quạt', 'q quat'],
  ['r', 'R · Cái rổ', 'r ro'], ['s', 'S · Chim sẻ', 's chim se'], ['t', 'T · Tàu thủy', 't tau'],
  ['u', 'U · Quả su su', 'u su su'], ['uw', 'Ư · Bức thư', 'uw thu'], ['v', 'V · Vẽ tranh', 'v ve tranh'],
  ['x', 'X · Xe đạp', 'x xe dap'], ['y', 'Y · Đôi giày', 'y giay'],
];

export const ILLUSTRATION_CATALOG: IllustrationItem[] = [
  ...TOPIC_ITEMS,
  ...LETTER_ENTRIES.map(([code, label, kw]) => ({
    path: `/assets/img/letters/${code}.webp`,
    label,
    category: 'letters' as const,
    keywords: `chu cai letter ${kw}`,
  })),
];

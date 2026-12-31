/**
 * Bộ máy Thiên văn & Lịch Vạn Niên Việt Nam (UTF-8, UTC+7)
 * Dựa trên thuật toán Hồ Ngọc Đức (Jean Meeus astronomical calculations)
 * Hỗ trợ chuyển đổi Dương ↔ Âm (1900–2100), Can Chi, Nạp Âm 60 Hoa Giáp,
 * 12 Thần Sát Hoàng/Hắc Đạo, 12 Trực Kiến Trừ, 6 Giờ Hoàng Đạo,
 * 24 Tiết Khí theo Kinh độ Mặt Trời, Hướng Xuất Hành, Tuổi Xung Khắc,
 * Lễ Tết Việt Nam và Ca dao / Danh ngôn theo ngày.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LunarEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PI = Math.PI;
  var TZ_VN = 7;

  var CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  var CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  var CAN_HAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var CHI_HAN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ZODIAC_ANIMALS = [
    'Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn',
    'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn'
  ];

  var WEEKDAYS_VI = [
    'Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'
  ];
  var WEEKDAYS_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  var LUNAR_MONTH_NAMES = [
    '', 'Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu',
    'Bảy', 'Tám', 'Chín', 'Mười', 'Mười Một', 'Chạp'
  ];

  var HOUR_RANGES = [
    '23h–01h', '01h–03h', '03h–05h', '05h–07h',
    '07h–09h', '09h–11h', '11h–13h', '13h–15h',
    '15h–17h', '17h–19h', '19h–21h', '21h–23h'
  ];

  // 60 Hoa Giáp Nạp Âm (theo chỉ số 0..59 = cặp (canIdx, chiIdx) hợp lệ)
  // Mỗi cặp 2 năm/ngày liên tiếp dùng chung 1 Nạp Âm (30 hành)
  var NAP_AM_30 = [
    { name: 'Hải Trung Kim', element: 'Kim', desc: 'Vàng trong biển' },
    { name: 'Lư Trung Hỏa', element: 'Hỏa', desc: 'Lửa trong lò' },
    { name: 'Đại Lâm Mộc', element: 'Mộc', desc: 'Gỗ rừng già' },
    { name: 'Lộ Bàng Thổ', element: 'Thổ', desc: 'Đất ven đường' },
    { name: 'Kiếm Phong Kim', element: 'Kim', desc: 'Vàng mũi kiếm' },
    { name: 'Sơn Đầu Hỏa', element: 'Hỏa', desc: 'Lửa đầu núi' },
    { name: 'Giản Hạ Thủy', element: 'Thủy', desc: 'Nước khe suối' },
    { name: 'Thành Đầu Thổ', element: 'Thổ', desc: 'Đất đầu thành' },
    { name: 'Bạch Lạp Kim', element: 'Kim', desc: 'Vàng sáp ong' },
    { name: 'Dương Liễu Mộc', element: 'Mộc', desc: 'Gỗ cây liễu' },
    { name: 'Tuyền Trung Thủy', element: 'Thủy', desc: 'Nước trong suối' },
    { name: 'Ốc Thượng Thổ', element: 'Thổ', desc: 'Đất nóc nhà' },
    { name: 'Tích Lịch Hỏa', element: 'Hỏa', desc: 'Lửa sấm sét' },
    { name: 'Tùng Bách Mộc', element: 'Mộc', desc: 'Gỗ tùng bách' },
    { name: 'Trường Lưu Thủy', element: 'Thủy', desc: 'Nước chảy dài' },
    { name: 'Sa Trung Kim', element: 'Kim', desc: 'Vàng trong cát' },
    { name: 'Sơn Hạ Hỏa', element: 'Hỏa', desc: 'Lửa dưới núi' },
    { name: 'Bình Địa Mộc', element: 'Mộc', desc: 'Gỗ đồng bằng' },
    { name: 'Bích Thượng Thổ', element: 'Thổ', desc: 'Đất trên vách' },
    { name: 'Kim Bạch Kim', element: 'Kim', desc: 'Vàng pha bạc' },
    { name: 'Phú Đăng Hỏa', element: 'Hỏa', desc: 'Lửa đèn dầu' },
    { name: 'Thiên Hà Thủy', element: 'Thủy', desc: 'Nước sông Ngân' },
    { name: 'Đại Trạch Thổ', element: 'Thổ', desc: 'Đất nền nhà' },
    { name: 'Thoa Xuyến Kim', element: 'Kim', desc: 'Vàng trang sức' },
    { name: 'Tang Đố Mộc', element: 'Mộc', desc: 'Gỗ cây dâu' },
    { name: 'Đại Khê Thủy', element: 'Thủy', desc: 'Nước khe lớn' },
    { name: 'Sa Trung Thổ', element: 'Thổ', desc: 'Đất pha cát' },
    { name: 'Thiên Thượng Hỏa', element: 'Hỏa', desc: 'Lửa trên trời' },
    { name: 'Thạch Lựu Mộc', element: 'Mộc', desc: 'Gỗ cây lựu đá' },
    { name: 'Đại Hải Thủy', element: 'Thủy', desc: 'Nước biển lớn' }
  ];

  // 12 Thần Sát (12 Kiến Thần theo Chi tháng & Chi ngày)
  var THAN_SAT_12 = [
    { name: 'Thanh Long', auspicious: true, note: 'Đại cát, thuận mọi việc lành' },
    { name: 'Minh Đường', auspicious: true, note: 'Cát lợi gặp quý nhân, khai trương' },
    { name: 'Thiên Hình', auspicious: false, note: 'Nên thận trọng giấy tờ, kiện tụng' },
    { name: 'Chu Tước', auspicious: false, note: 'Tránh tranh cãi, khẩu thiệt' },
    { name: 'Kim Quỹ', auspicious: true, note: 'Tốt cho cầu tài, cưới hỏi, cất giữ' },
    { name: 'Thiên Đức', auspicious: true, note: 'Hoàng đạo, phúc đức hanh thông' },
    { name: 'Bạch Hổ', auspicious: false, note: 'Hạn chế khởi công, đi xa vội vàng' },
    { name: 'Ngọc Đường', auspicious: true, note: 'Tốt cho học hành, ký kết, tu sửa' },
    { name: 'Thiên Lao', auspicious: false, note: 'Nên giữ bình tĩnh, tránh việc lớn' },
    { name: 'Nguyên Vũ', auspicious: false, note: 'Cẩn trọng thất lạc, bảo quản tài sản' },
    { name: 'Tư Mệnh', auspicious: true, note: 'Cát lành cho cầu phúc, khởi sự' },
    { name: 'Câu Trần', auspicious: false, note: 'Tránh động thổ, tranh chấp đất đai' }
  ];

  // Khởi Thanh Long theo Chi tháng (tháng Giêng=Dần(2) khởi Tý(0)...)
  // Quy tắc truyền thống:
  // Tháng 1, 7 (Dần, Thân) -> Tý (0)
  // Tháng 2, 8 (Mão, Dậu) -> Dần (2)
  // Tháng 3, 9 (Thìn, Tuất) -> Thìn (4)
  // Tháng 4, 10 (Tỵ, Hợi) -> Ngọ (6)
  // Tháng 5, 11 (Ngọ, Tý) -> Thân (8)
  // Tháng 6, 12 (Mùi, Sửu) -> Tuất (10)
  var THANH_LONG_START_BY_MONTH = [0, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6, 8, 10];

  // 6 Giờ Hoàng Đạo theo Chi ngày (lập bảng chuẩn theo Ngọc Hạp Ký)
  var HOANG_DAO_HOUR_TABLE = [
    [0, 1, 3, 6, 8, 9],   // Tý, Ngọ: Tý, Sửu, Mão, Ngọ, Thân, Dậu
    [2, 3, 5, 8, 10, 11], // Sửu, Mùi: Dần, Mão, Tỵ, Thân, Tuất, Hợi
    [0, 1, 4, 5, 7, 10],  // Dần, Thân: Tý, Sửu, Thìn, Tỵ, Mùi, Tuất
    [0, 2, 3, 6, 7, 9],   // Mão, Dậu: Tý, Dần, Mão, Ngọ, Mùi, Dậu
    [2, 4, 5, 8, 9, 11],  // Thìn, Tuất: Dần, Thìn, Tỵ, Thân, Dậu, Hợi
    [1, 4, 6, 7, 10, 11]  // Tỵ, Hợi: Sửu, Thìn, Ngọ, Mùi, Tuất, Hợi
  ];

  // 12 Trực Kiến Trừ
  var TRUC_12 = [
    { name: 'Kiến', rating: 'Trung bình', should: 'Xuất hành, nhậm chức, cầu phúc', avoid: 'Động thổ, khai trương lớn' },
    { name: 'Trừ', rating: 'Tốt', should: 'Dọn dẹp, chữa bệnh, giải hạn, cúng tế', avoid: 'Ký kết vội vàng, cho vay lớn' },
    { name: 'Mãn', rating: 'Tốt', should: 'Cầu tài, khai trương, cưới hỏi, tích trữ', avoid: 'Nhậm chức mới, đi xa đường thủy' },
    { name: 'Bình', rating: 'Trung bình', should: 'Sửa sang nhà cửa, giao tế, gặp gỡ', avoid: 'Kiện tụng, khởi công đào móng' },
    { name: 'Định', rating: 'Tốt', should: 'Giao dịch, ký hợp đồng, an vị, học tập', avoid: 'Xuất hành xa, thưa kiện' },
    { name: 'Chấp', rating: 'Trung bình', should: 'Gieo trồng, xây dựng nhỏ, tu bổ', avoid: 'Dời nhà, mở cửa hàng mới' },
    { name: 'Phá', rating: 'Xấu', should: 'Phá dỡ cũ, thanh lý, dọn kho', avoid: 'Cưới hỏi, khai trương, ký kết lớn' },
    { name: 'Nguy', rating: 'Xấu', should: 'Cúng tế, nghỉ ngơi, suy ngẫm', avoid: 'Leo cao, đi sông nước, đầu tư mạo hiểm' },
    { name: 'Thành', rating: 'Đại cát', should: 'Khai trương, cưới hỏi, khởi công, nhập trạch', avoid: 'Tranh chấp, kiện tụng' },
    { name: 'Thu', rating: 'Tốt', should: 'Thu hoạch, thu hồi công nợ, cất giữ', avoid: 'An táng, mở đường, xuất hành xa' },
    { name: 'Khai', rating: 'Đại cát', should: 'Mở hàng, động thổ, giao dịch, du xuân', avoid: 'An táng, việc u buồn' },
    { name: 'Bế', rating: 'Xấu', should: 'Đắp bờ, cất trữ, tĩnh tâm nghỉ ngơi', avoid: 'Khai trương, cưới hỏi, xuất hành' }
  ];

  // 24 Tiết khí bắt đầu từ Xuân phân (kinh độ Mặt Trời = 0°)
  var SOLAR_TERMS = [
    'Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng',
    'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ',
    'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết', 'Đại tuyết',
    'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập'
  ];

  var SOLAR_TERM_DESC = {
    'Tiểu hàn': 'Trời bắt đầu rét đậm, ấm áp quây quần bên gia đình.',
    'Đại hàn': 'Tiết lạnh nhất trong năm, chuẩn bị đón sắc xuân về.',
    'Lập xuân': 'Khởi đầu mùa xuân mới, vạn vật đâm chồi nảy lộc.',
    'Vũ thủy': 'Mưa xuân lất phất, đất trời tươi tốt sinh sôi.',
    'Kinh trập': 'Tiếng sấm đầu mùa đánh thức muôn loài sau giấc đông.',
    'Xuân phân': 'Ngày đêm dài bằng nhau, giữa độ xuân tươi đẹp.',
    'Thanh minh': 'Trời trong sáng, dịp tảo mộ tri ân tổ tiên.',
    'Cốc vũ': 'Mưa rào nuôi dưỡng mùa màng xanh tốt.',
    'Lập hạ': 'Khởi đầu mùa hè, nắng ấm rực rỡ phương Nam.',
    'Tiểu mãn': 'Hạt lúa bắt đầu căng mẩy, gió hè dịu nhẹ.',
    'Mang chủng': 'Mùa gieo gặt rộn ràng, cây trái sum suê.',
    'Hạ chí': 'Ngày dài nhất trong năm, ánh dương cực thịnh.',
    'Tiểu thử': 'Tiết nắng nóng bắt đầu tăng dần.',
    'Đại thử': 'Cao điểm mùa hè, chú ý nghỉ ngơi điều độ.',
    'Lập thu': 'Chớm sang thu, làn gió heo may dễ chịu.',
    'Xử thử': 'Cái nóng dịu bớt, trời xanh mây trắng cao.',
    'Bạch lộ': 'Sương sớm đọng trên lá, sáng tối se lạnh.',
    'Thu phân': 'Ngày đêm cân bằng, tiết trời thu thanh khiết.',
    'Hàn lộ': 'Sương lạnh hơn, báo hiệu đông sắp chạm ngõ.',
    'Sương giáng': 'Sương giá nhẹ vùng cao, lá đổi sắc vàng.',
    'Lập đông': 'Khởi đầu mùa đông, bồi bổ sức khỏe ấm áp.',
    'Tiểu tuyết': 'Khí lạnh lan rộng, trời dịu mát tĩnh tại.',
    'Đại tuyết': 'Mùa đông vào sâu, giữ ấm thân tâm an nhiên.',
    'Đông chí': 'Đêm dài nhất năm, dương khí bắt đầu sinh trở lại.'
  };

  // Hướng xuất hành theo Thiên Can ngày (0=Giáp .. 9=Quý)
  var HY_THAN_BY_CAN = [
    'Đông Bắc', 'Tây Bắc', 'Tây Nam', 'Chính Nam', 'Đông Nam',
    'Đông Bắc', 'Tây Bắc', 'Tây Nam', 'Chính Nam', 'Đông Nam'
  ];
  var TAI_THAN_BY_CAN = [
    'Đông Nam', 'Đông Nam', 'Chính Đông', 'Chính Đông', 'Chính Bắc',
    'Chính Nam', 'Tây Nam', 'Tây Nam', 'Chính Tây', 'Tây Bắc'
  ];
  var HAC_THAN_BY_CAN = [
    'Đông Nam', 'Tây Nam', 'Đông Nam', 'Tây Bắc', 'Chính Bắc',
    'Chính Tây', 'Tây Nam', 'Đông Bắc', 'Chính Nam', 'Chính Đông'
  ];

  // Ca dao, Tục ngữ & Danh ngôn Việt Nam truyền thống (luân phiên trên tờ lịch block)
  var QUOTES_VI = [
    { text: 'Mùa xuân là Tết trồng cây, làm cho đất nước càng ngày càng xuân.', author: 'Chủ tịch Hồ Chí Minh' },
    { text: 'Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra.', author: 'Ca dao Việt Nam' },
    { text: 'Bầu ơi thương lấy bí cùng, tuy rằng khác giống nhưng chung một giàn.', author: 'Ca dao Việt Nam' },
    { text: 'Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.', author: 'Tục ngữ Việt Nam' },
    { text: 'Uống nước nhớ nguồn, ăn quả nhớ người trồng cây.', author: 'Tục ngữ Việt Nam' },
    { text: 'Đất lành chim đậu, lòng ngay phúc đầy.', author: 'Ngạn ngữ Việt' },
    { text: 'Thuận vợ thuận chồng tát biển Đông cũng cạn.', author: 'Tục ngữ Việt Nam' },
    { text: 'Có công mài sắt, có ngày nên kim.', author: 'Tục ngữ Việt Nam' },
    { text: 'Lời nói chẳng mất tiền mua, lựa lời mà nói cho vừa lòng nhau.', author: 'Ca dao Việt Nam' },
    { text: 'Đi một ngày đàng, học một sàng khôn.', author: 'Tục ngữ Việt Nam' },
    { text: 'Thương người như thể thương thân.', author: 'Tục ngữ Việt Nam' },
    { text: 'Lá lành đùm lá rách, hòa thuận ấm êm nhà.', author: 'Tục ngữ Việt Nam' },
    { text: 'Tâm an vạn sự an, lòng sáng đường rộng mở.', author: 'Triết lý Phương Đông' },
    { text: 'Trăm năm bia đá thì mòn, nghìn năm bia miệng vẫn còn trơ trơ.', author: 'Ca dao Việt Nam' },
    { text: 'Tích đức hành thiện, phúc lộc tự tìm đến.', author: 'Châm ngôn cổ' },
    { text: 'Kính trên nhường dưới, gia đạo thịnh vượng.', author: 'Gia huấn ca' },
    { text: 'Cần cù bù thông minh, bền bỉ ắt thành công.', author: 'Ngạn ngữ Việt' },
    { text: 'Nhà sạch thì mát, bát sạch ngon cơm.', author: 'Tục ngữ Việt Nam' },
    { text: 'Đầu năm mua muối, cuối năm mua vôi.', author: 'Phong tục Tết Việt' },
    { text: 'Thịt mỡ, dưa hành, câu đối đỏ — Cây nêu, tràng pháo, bánh chưng xanh.', author: 'Ca dao Tết Việt' },
    { text: 'Hoa đào khoe sắc Bắc phương, mai vàng rực rỡ gió sương phương Nam.', author: 'Sắc xuân Việt Nam' },
    { text: 'Đêm ba mươi Tết sum vầy, chén trà ấm áp đong đầy yêu thương.', author: 'Phong vị Tết cổ truyền' },
    { text: 'An khang thịnh vượng, vạn sự như ý.', author: 'Lời chúc Xuân Đinh Mùi' },
    { text: 'Phúc sinh phú quý gia đường thịnh, lộc tiến vinh hoa tử tôn hưng.', author: 'Câu đối cổ' },
    { text: 'Hòa khí sinh tài, kiên nhẫn thành đại sự.', author: 'Triết lý sống' },
    { text: 'Biết đủ là giàu, biết dừng là khôn.', author: 'Cổ nhân dạy' },
    { text: 'Giữ tâm thanh tịnh giữa dòng đời vạn biến.', author: 'Thiền ngôn' },
    { text: 'Sống chậm lại một nhịp để thấy nắng xuân dịu dàng.', author: 'Tản văn Việt' },
    { text: 'Học tập như con thuyền đi ngược nước, không tiến ắt lùi.', author: 'Danh ngôn cổ' },
    { text: 'Nhân hậu là gốc của phúc lành, chân thành là cầu của tri kỷ.', author: 'Châm ngôn nhân sinh' }
  ];

  // Lễ Dương lịch Việt Nam
  var SOLAR_HOLIDAYS = {
    '1-1': { name: 'Tết Dương lịch', isMajor: true, type: 'solar', off: true },
    '14-2': { name: 'Lễ Tình nhân (Valentine)', isMajor: false, type: 'solar' },
    '27-2': { name: 'Ngày Thầy thuốc Việt Nam', isMajor: false, type: 'solar' },
    '8-3': { name: 'Quốc tế Phụ nữ', isMajor: false, type: 'solar' },
    '26-3': { name: 'Thành lập Đoàn TNCS HCM', isMajor: false, type: 'solar' },
    '30-4': { name: 'Giải phóng miền Nam', isMajor: true, type: 'solar', off: true },
    '1-5': { name: 'Quốc tế Lao động', isMajor: true, type: 'solar', off: true },
    '7-5': { name: 'Chiến thắng Điện Biên Phủ', isMajor: false, type: 'solar' },
    '19-5': { name: 'Ngày sinh Chủ tịch Hồ Chí Minh', isMajor: false, type: 'solar' },
    '1-6': { name: 'Quốc tế Thiếu nhi', isMajor: false, type: 'solar' },
    '28-6': { name: 'Ngày Gia đình Việt Nam', isMajor: false, type: 'solar' },
    '27-7': { name: 'Ngày Thương binh Liệt sĩ', isMajor: false, type: 'solar' },
    '19-8': { name: 'Cách mạng Tháng Tám', isMajor: false, type: 'solar' },
    '2-9': { name: 'Quốc khánh Việt Nam', isMajor: true, type: 'solar', off: true },
    '10-10': { name: 'Giải phóng Thủ đô', isMajor: false, type: 'solar' },
    '13-10': { name: 'Ngày Doanh nhân Việt Nam', isMajor: false, type: 'solar' },
    '20-10': { name: 'Ngày Phụ nữ Việt Nam', isMajor: false, type: 'solar' },
    '20-11': { name: 'Ngày Nhà giáo Việt Nam', isMajor: false, type: 'solar' },
    '22-12': { name: 'Ngày Thành lập QĐND Việt Nam', isMajor: false, type: 'solar' },
    '24-12': { name: 'Đêm Giáng sinh (Noel)', isMajor: false, type: 'solar' },
    '25-12': { name: 'Lễ Giáng sinh', isMajor: false, type: 'solar' }
  };

  // Lễ Âm lịch Việt Nam
  var LUNAR_HOLIDAYS = {
    '1-1': { name: 'Mùng 1 Tết Nguyên Đán', isMajor: true, type: 'lunar', off: true },
    '2-1': { name: 'Mùng 2 Tết Nguyên Đán', isMajor: true, type: 'lunar', off: true },
    '3-1': { name: 'Mùng 3 Tết Nguyên Đán', isMajor: true, type: 'lunar', off: true },
    '4-1': { name: 'Mùng 4 Tết', isMajor: false, type: 'lunar' },
    '15-1': { name: 'Tết Nguyên Tiêu (Rằm tháng Giêng)', isMajor: true, type: 'lunar' },
    '3-3': { name: 'Tết Hàn Thực', isMajor: false, type: 'lunar' },
    '10-3': { name: 'Giỗ Tổ Hùng Vương', isMajor: true, type: 'lunar', off: true },
    '15-4': { name: 'Lễ Phật Đản', isMajor: true, type: 'lunar' },
    '5-5': { name: 'Tết Đoan Ngọ', isMajor: true, type: 'lunar' },
    '7-7': { name: 'Lễ Thất Tịch', isMajor: false, type: 'lunar' },
    '15-7': { name: 'Lễ Vu Lan (Rằm tháng Bảy)', isMajor: true, type: 'lunar' },
    '15-8': { name: 'Tết Trung Thu', isMajor: true, type: 'lunar' },
    '9-9': { name: 'Tết Trùng Cửu', isMajor: false, type: 'lunar' },
    '10-10': { name: 'Tết Cơm Mới (Trùng Thập)', isMajor: false, type: 'lunar' },
    '23-12': { name: 'Tiễn Ông Công Ông Táo', isMajor: true, type: 'lunar' }
  };

  // --- Core Astronomical Functions (Ho Ngoc Duc algorithm) ---
  function INT(d) {
    return Math.floor(d);
  }

  function jdFromDate(dd, mm, yy) {
    var a = INT((14 - mm) / 12);
    var y = yy + 4800 - a;
    var m = mm + 12 * a - 3;
    var jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
    if (jd < 2299161) {
      jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
    }
    return jd;
  }

  function jdToDate(jd) {
    var a, b, c, d, e, m, day, month, year;
    if (jd > 2299160) {
      a = jd + 32044;
      b = INT((4 * a + 3) / 146097);
      c = a - INT((b * 146097) / 4);
    } else {
      b = 0;
      c = jd + 32082;
    }
    d = INT((4 * c + 3) / 1461);
    e = c - INT((1461 * d) / 4);
    m = INT((5 * e + 2) / 153);
    day = e - INT((153 * m + 2) / 5) + 1;
    month = m + 3 - 12 * INT(m / 10);
    year = b * 100 + d - 4800 + INT(m / 10);
    return [day, month, year];
  }

  function NewMoon(k) {
    var T = k / 1236.85;
    var T2 = T * T;
    var T3 = T2 * T;
    var dr = PI / 180;
    var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    var Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    var F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    var C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    var deltat;
    if (T < -11) {
      deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
    } else {
      deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
    }
    return Jd1 + C1 - deltat;
  }

  function SunLongitude(jdn) {
    var T = (jdn - 2451545.0) / 36525.0;
    var T2 = T * T;
    var dr = PI / 180;
    var M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    var DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    var L = (L0 + DL) * dr;
    L -= PI * 2 * INT(L / (PI * 2));
    if (L < 0) L += PI * 2;
    return L;
  }

  function getSunLongitude(dayNumber, timeZone) {
    return INT(SunLongitude(dayNumber - 0.5 - timeZone / 24.0) / PI * 6);
  }

  function getSunLongitudeDeg(dayNumber, timeZone) {
    var rad = SunLongitude(dayNumber - 0.5 - timeZone / 24.0);
    return (rad * 180) / PI;
  }

  function getNewMoonDay(k, timeZone) {
    return INT(NewMoon(k) + 0.5 + timeZone / 24.0);
  }

  function getLunarMonth11(yy, timeZone) {
    var off = jdFromDate(31, 12, yy) - 2415021;
    var k = INT(off / 29.530588853);
    var nm = getNewMoonDay(k, timeZone);
    var sunLong = getSunLongitude(nm, timeZone);
    if (sunLong >= 9) {
      nm = getNewMoonDay(k - 1, timeZone);
    }
    return nm;
  }

  function getLeapMonthOffset(a11, timeZone) {
    var k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    var last = 0;
    var i = 1;
    var arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    do {
      last = arc;
      i++;
      arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    } while (arc !== last && i < 14);
    return i - 1;
  }

  function convertSolar2Lunar(dd, mm, yy, timeZone) {
    timeZone = timeZone === undefined ? TZ_VN : timeZone;
    var dayNumber = jdFromDate(dd, mm, yy);
    var k = INT((dayNumber - 2415021.076998695) / 29.530588853);
    var monthStart = getNewMoonDay(k + 1, timeZone);
    if (monthStart > dayNumber) {
      monthStart = getNewMoonDay(k, timeZone);
    }
    var a11 = getLunarMonth11(yy, timeZone);
    var b11 = a11;
    var lunarYear;
    if (a11 >= monthStart) {
      lunarYear = yy;
      a11 = getLunarMonth11(yy - 1, timeZone);
    } else {
      lunarYear = yy + 1;
      b11 = getLunarMonth11(yy + 1, timeZone);
    }
    var lunarDay = dayNumber - monthStart + 1;
    var diff = INT((monthStart - a11) / 29);
    var lunarLeap = 0;
    var lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      var leapMonthDiff = getLeapMonthOffset(a11, timeZone);
      if (diff >= leapMonthDiff) {
        lunarMonth = diff + 10;
        if (diff === leapMonthDiff) {
          lunarLeap = 1;
        }
      }
    }
    if (lunarMonth > 12) {
      lunarMonth -= 12;
    }
    if (lunarMonth >= 11 && diff < 4) {
      lunarYear -= 1;
    }
    return [lunarDay, lunarMonth, lunarYear, lunarLeap];
  }

  function convertLunar2Solar(lunarDay, lunarMonth, lunarYear, lunarLeap, timeZone) {
    timeZone = timeZone === undefined ? TZ_VN : timeZone;
    lunarLeap = lunarLeap ? 1 : 0;
    var a11, b11;
    if (lunarMonth < 11) {
      a11 = getLunarMonth11(lunarYear - 1, timeZone);
      b11 = getLunarMonth11(lunarYear, timeZone);
    } else {
      a11 = getLunarMonth11(lunarYear, timeZone);
      b11 = getLunarMonth11(lunarYear + 1, timeZone);
    }
    var k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
    var off = lunarMonth - 11;
    if (off < 0) off += 12;
    if (b11 - a11 > 365) {
      var leapOff = getLeapMonthOffset(a11, timeZone);
      var leapMonth = leapOff - 2;
      if (leapMonth < 0) leapMonth += 12;
      if (lunarLeap !== 0 && lunarMonth !== leapMonth) {
        return null;
      } else if (lunarLeap !== 0 || off >= leapOff) {
        off += 1;
      }
    }
    var monthStart = getNewMoonDay(k + off, timeZone);
    var solar = jdToDate(monthStart + lunarDay - 1);
    // Validate lunar day doesn't overflow month length
    var check = convertSolar2Lunar(solar[0], solar[1], solar[2], timeZone);
    if (check[0] !== lunarDay || check[1] !== lunarMonth || check[2] !== lunarYear || check[3] !== lunarLeap) {
      return null;
    }
    return solar;
  }

  function getLunarMonthLength(lunarMonth, lunarYear, lunarLeap, timeZone) {
    timeZone = timeZone === undefined ? TZ_VN : timeZone;
    var start = convertLunar2Solar(1, lunarMonth, lunarYear, lunarLeap, timeZone);
    if (!start) return 30;
    var jdStart = jdFromDate(start[0], start[1], start[2]);
    var nextDay = jdToDate(jdStart + 29);
    var check = convertSolar2Lunar(nextDay[0], nextDay[1], nextDay[2], timeZone);
    return check[0] === 30 ? 30 : 29;
  }

  // --- Can Chi & Nạp Âm ---
  function mod(a, b) {
    return ((a % b) + b) % b;
  }

  function getYearCanChi(lunarYear) {
    var canIdx = mod(lunarYear + 6, 10);
    var chiIdx = mod(lunarYear + 8, 12);
    return {
      canIdx: canIdx,
      chiIdx: chiIdx,
      can: CAN[canIdx],
      chi: CHI[chiIdx],
      animal: ZODIAC_ANIMALS[chiIdx],
      text: CAN[canIdx] + ' ' + CHI[chiIdx]
    };
  }

  function getMonthCanChi(lunarMonth, lunarYear) {
    var yearCanIdx = mod(lunarYear + 6, 10);
    // Ngũ hổ độn: Giáp Kỷ khởi Bính Dần (canIdx = 2)
    var canIdx = mod(yearCanIdx * 2 + lunarMonth + 1, 10);
    var chiIdx = mod(lunarMonth + 1, 12); // tháng 1 -> Dần (2)
    return {
      canIdx: canIdx,
      chiIdx: chiIdx,
      can: CAN[canIdx],
      chi: CHI[chiIdx],
      text: CAN[canIdx] + ' ' + CHI[chiIdx]
    };
  }

  function getDayCanChi(jd) {
    var canIdx = mod(jd + 9, 10);
    var chiIdx = mod(jd + 1, 12);
    return {
      canIdx: canIdx,
      chiIdx: chiIdx,
      can: CAN[canIdx],
      chi: CHI[chiIdx],
      text: CAN[canIdx] + ' ' + CHI[chiIdx]
    };
  }

  function getHour0CanChi(dayCanIdx) {
    // Ngũ thử độn: Giáp Kỷ khởi Giáp Tý (0)
    var canIdx = mod(dayCanIdx * 2, 10);
    return {
      canIdx: canIdx,
      chiIdx: 0,
      can: CAN[canIdx],
      chi: 'Tý',
      text: CAN[canIdx] + ' Tý'
    };
  }

  function getSexagenaryIndex(canIdx, chiIdx) {
    // Tìm i in 0..59 sao cho i % 10 === canIdx && i % 12 === chiIdx
    for (var i = 0; i < 60; i++) {
      if (i % 10 === canIdx && i % 12 === chiIdx) return i;
    }
    return 0;
  }

  function getNapAm(canIdx, chiIdx) {
    var idx60 = getSexagenaryIndex(canIdx, chiIdx);
    return NAP_AM_30[INT(idx60 / 2)];
  }

  // --- Hoàng Đạo / Hắc Đạo, Trực, Giờ Hoàng Đạo ---
  function getHoangDaoDay(lunarMonth, dayChiIdx) {
    var startChi = THANH_LONG_START_BY_MONTH[lunarMonth] || 0;
    var offset = mod(dayChiIdx - startChi, 12);
    return THAN_SAT_12[offset];
  }

  function getHoangDaoHours(dayChiIdx) {
    var group = mod(dayChiIdx, 6);
    var hourChis = HOANG_DAO_HOUR_TABLE[group];
    return hourChis.map(function (chiIdx) {
      return {
        chiIdx: chiIdx,
        chi: CHI[chiIdx],
        range: HOUR_RANGES[chiIdx]
      };
    });
  }

  function getTruc(lunarMonth, dayChiIdx) {
    // Trực Kiến rơi vào ngày có Địa chi trùng Địa chi tháng (tháng 1 = Dần = 2)
    var monthChi = mod(lunarMonth + 1, 12);
    var idx = mod(dayChiIdx - monthChi, 12);
    return TRUC_12[idx];
  }

  // --- 24 Tiết Khí ---
  function getSolarTermIndex(jd) {
    // Sử dụng giữa ngày (12h trưa UTC+7) để tránh lệch biên 0h
    var deg = (SunLongitude(jd - TZ_VN / 24.0) * 180) / PI;
    return INT(deg / 15) % 24;
  }

  function getSolarTermAtBoundary(jd) {
    // Kiểm tra có phải ngày giao tiết khí (kinh độ mặt trời vượt bội số 15° trong ngày theo UTC+7)
    var d0 = (SunLongitude(jd - 0.5 - TZ_VN / 24.0) * 180) / PI;
    var d1 = (SunLongitude(jd + 0.5 - TZ_VN / 24.0) * 180) / PI;
    var i0 = INT(d0 / 15) % 24;
    var i1 = INT(d1 / 15) % 24;
    if (i0 !== i1) {
      return {
        isExact: true,
        index: i1,
        name: SOLAR_TERMS[i1],
        desc: SOLAR_TERM_DESC[SOLAR_TERMS[i1]] || ''
      };
    }
    return {
      isExact: false,
      index: i0,
      name: SOLAR_TERMS[i0],
      desc: SOLAR_TERM_DESC[SOLAR_TERMS[i0]] || ''
    };
  }

  function getAllSolarTermsInYear(year) {
    var list = [];
    var jdStart = jdFromDate(1, 1, year);
    var jdEnd = jdFromDate(31, 12, year);
    for (var jd = jdStart; jd <= jdEnd; jd++) {
      var st = getSolarTermAtBoundary(jd);
      if (st.isExact) {
        var solar = jdToDate(jd);
        var lunar = convertSolar2Lunar(solar[0], solar[1], solar[2], TZ_VN);
        list.push({
          index: st.index,
          name: st.name,
          desc: st.desc,
          solar: { day: solar[0], month: solar[1], year: solar[2] },
          lunar: { day: lunar[0], month: lunar[1], year: lunar[2], leap: lunar[3] },
          jd: jd
        });
      }
    }
    return list;
  }

  // --- Hướng xuất hành & Tuổi xung ---
  function getXuatHanh(dayCanIdx) {
    return {
      hyThan: HY_THAN_BY_CAN[dayCanIdx],
      taiThan: TAI_THAN_BY_CAN[dayCanIdx],
      hacThan: HAC_THAN_BY_CAN[dayCanIdx]
    };
  }

  function getTuoiXung(dayChiIdx) {
    // Lục xung (đối diện nhau trên vòng 12 địa chi)
    var lucXungIdx = mod(dayChiIdx + 6, 12);
    // Tam hợp tương hỗ
    var tamHop1 = mod(dayChiIdx + 4, 12);
    var tamHop2 = mod(dayChiIdx + 8, 12);
    return {
      xung: CHI[lucXungIdx] + ' (' + ZODIAC_ANIMALS[lucXungIdx] + ')',
      hop: CHI[tamHop1] + ', ' + CHI[tamHop2]
    };
  }

  // --- Ngày lễ Tết Việt Nam ---
  function getHolidays(dd, mm, yy, lDay, lMonth, lLeap) {
    var items = [];
    var sKey = dd + '-' + mm;
    if (SOLAR_HOLIDAYS[sKey]) {
      items.push(SOLAR_HOLIDAYS[sKey]);
    }
    if (!lLeap) {
      var lKey = lDay + '-' + lMonth;
      if (LUNAR_HOLIDAYS[lKey]) {
        items.push(LUNAR_HOLIDAYS[lKey]);
      }
      // Giao thừa / Tất niên (ngày cuối cùng tháng Chạp)
      if (lMonth === 12 && (lDay === 29 || lDay === 30)) {
        var nextSolar = jdToDate(jdFromDate(dd, mm, yy) + 1);
        var nextLunar = convertSolar2Lunar(nextSolar[0], nextSolar[1], nextSolar[2], TZ_VN);
        if (nextLunar[0] === 1 && nextLunar[1] === 1) {
          items.push({
            name: 'Giao thừa (Tất niên ' + lDay + ' Chạp)',
            isMajor: true,
            type: 'lunar',
            off: true
          });
        }
      }
    }
    return items;
  }

  function getQuoteForDate(jd) {
    return QUOTES_VI[mod(jd, QUOTES_VI.length)];
  }

  function getWeekday(jd) {
    // 0 = Chủ Nhật .. 6 = Thứ Bảy
    return mod(jd + 1, 7);
  }

  function getLunarMonthName(lunarMonth, isLeap) {
    var base = LUNAR_MONTH_NAMES[lunarMonth] || String(lunarMonth);
    return (isLeap ? 'Nhuận ' : '') + base;
  }

  function getDayInfo(dd, mm, yy) {
    var jd = jdFromDate(dd, mm, yy);
    var weekdayIdx = getWeekday(jd);
    var lunar = convertSolar2Lunar(dd, mm, yy, TZ_VN);
    var lDay = lunar[0];
    var lMonth = lunar[1];
    var lYear = lunar[2];
    var lLeap = lunar[3];
    var lMonthLen = getLunarMonthLength(lMonth, lYear, lLeap, TZ_VN);

    var yearCC = getYearCanChi(lYear);
    var monthCC = getMonthCanChi(lMonth, lYear);
    var dayCC = getDayCanChi(jd);
    var hour0CC = getHour0CanChi(dayCC.canIdx);
    var napAmDay = getNapAm(dayCC.canIdx, dayCC.chiIdx);
    var napAmYear = getNapAm(yearCC.canIdx, yearCC.chiIdx);

    var thanSat = getHoangDaoDay(lMonth, dayCC.chiIdx);
    var hoangDaoHours = getHoangDaoHours(dayCC.chiIdx);
    var truc = getTruc(lMonth, dayCC.chiIdx);
    var solarTerm = getSolarTermAtBoundary(jd);
    var xuatHanh = getXuatHanh(dayCC.canIdx);
    var tuoiXung = getTuoiXung(dayCC.chiIdx);
    var holidays = getHolidays(dd, mm, yy, lDay, lMonth, lLeap);
    var quote = getQuoteForDate(jd);

    return {
      jd: jd,
      solar: {
        day: dd,
        month: mm,
        year: yy,
        weekdayIdx: weekdayIdx,
        weekday: WEEKDAYS_VI[weekdayIdx],
        weekdayShort: WEEKDAYS_SHORT[weekdayIdx]
      },
      lunar: {
        day: lDay,
        month: lMonth,
        year: lYear,
        leap: lLeap === 1,
        monthName: getLunarMonthName(lMonth, lLeap === 1),
        monthLength: lMonthLen,
        monthType: lMonthLen === 30 ? 'Đủ' : 'Thiếu'
      },
      canChi: {
        year: yearCC,
        month: monthCC,
        day: dayCC,
        hour0: hour0CC
      },
      napAmDay: napAmDay,
      napAmYear: napAmYear,
      thanSat: thanSat,
      isHoangDao: thanSat.auspicious,
      hoangDaoHours: hoangDaoHours,
      truc: truc,
      solarTerm: solarTerm,
      xuatHanh: xuatHanh,
      tuoiXung: tuoiXung,
      holidays: holidays,
      quote: quote
    };
  }

  function getAllHolidaysInYear(year) {
    var list = [];
    var jdStart = jdFromDate(1, 1, year);
    var jdEnd = jdFromDate(31, 12, year);
    for (var jd = jdStart; jd <= jdEnd; jd++) {
      var s = jdToDate(jd);
      var l = convertSolar2Lunar(s[0], s[1], s[2], TZ_VN);
      var hols = getHolidays(s[0], s[1], s[2], l[0], l[1], l[3]);
      for (var i = 0; i < hols.length; i++) {
        list.push({
          name: hols[i].name,
          isMajor: !!hols[i].isMajor,
          off: !!hols[i].off,
          type: hols[i].type,
          solar: { day: s[0], month: s[1], year: s[2], weekday: WEEKDAYS_VI[getWeekday(jd)] },
          lunar: { day: l[0], month: l[1], year: l[2], leap: l[3] === 1, monthName: getLunarMonthName(l[1], l[3] === 1) },
          jd: jd
        });
      }
    }
    return list;
  }

  function getYearCanChiHan(year) {
    var canIdx = mod(year + 6, 10);
    var chiIdx = mod(year + 8, 12);
    return CAN_HAN[canIdx] + CHI_HAN[chiIdx];
  }

  function getTetDateInYear(year) {
    return convertLunar2Solar(1, 1, year, 0, TZ_VN);
  }

  function getYearSummary(year) {
    var cc = getYearCanChi(year);
    var napAm = getNapAm(cc.canIdx, cc.chiIdx);
    var tetSolar = getTetDateInYear(year);
    var leapMonth = 0;
    // Kiểm tra tháng nhuận trong năm Âm lịch `year`
    for (var m = 1; m <= 12; m++) {
      if (convertLunar2Solar(1, m, year, 1, TZ_VN)) {
        leapMonth = m;
        break;
      }
    }
    return {
      year: year,
      canChi: cc,
      canChiHan: getYearCanChiHan(year),
      napAm: napAm,
      tetSolar: tetSolar,
      leapMonth: leapMonth
    };
  }

  return {
    CAN: CAN,
    CHI: CHI,
    CAN_HAN: CAN_HAN,
    CHI_HAN: CHI_HAN,
    WEEKDAYS_VI: WEEKDAYS_VI,
    WEEKDAYS_SHORT: WEEKDAYS_SHORT,
    LUNAR_MONTH_NAMES: LUNAR_MONTH_NAMES,
    SOLAR_TERMS: SOLAR_TERMS,
    jdFromDate: jdFromDate,
    jdToDate: jdToDate,
    NewMoon: NewMoon,
    SunLongitude: SunLongitude,
    getSunLongitude: getSunLongitude,
    getSunLongitudeDeg: getSunLongitudeDeg,
    getNewMoonDay: getNewMoonDay,
    getLunarMonth11: getLunarMonth11,
    getLeapMonthOffset: getLeapMonthOffset,
    convertSolar2Lunar: convertSolar2Lunar,
    convertLunar2Solar: convertLunar2Solar,
    getLunarMonthLength: getLunarMonthLength,
    getYearCanChi: getYearCanChi,
    getYearCanChiHan: getYearCanChiHan,
    getTetDateInYear: getTetDateInYear,
    getYearSummary: getYearSummary,
    getMonthCanChi: getMonthCanChi,
    getDayCanChi: getDayCanChi,
    getHour0CanChi: getHour0CanChi,
    getNapAm: getNapAm,
    getHoangDaoDay: getHoangDaoDay,
    getHoangDaoHours: getHoangDaoHours,
    getTruc: getTruc,
    getSolarTermIndex: getSolarTermIndex,
    getSolarTermAtBoundary: getSolarTermAtBoundary,
    getAllSolarTermsInYear: getAllSolarTermsInYear,
    getXuatHanh: getXuatHanh,
    getTuoiXung: getTuoiXung,
    getHolidays: getHolidays,
    getAllHolidaysInYear: getAllHolidaysInYear,
    getLunarMonthName: getLunarMonthName,
    getWeekday: getWeekday,
    getDayInfo: getDayInfo
  };
});

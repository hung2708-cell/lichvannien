/**
 * Kho Văn Khấn Cổ Truyền Việt Nam & Dữ liệu Thước Lỗ Ban (52.2cm, 42.9cm, 38.8cm)
 * Chạy hoàn toàn offline, không phụ thuộc thư viện ngoài.
 */
(function (global) {
  'use strict';

  var VAN_KHAN = [
    {
      id: 'mung-1-ram',
      title: 'Văn khấn Mùng 1 & Ngày Rằm (Thần linh & Gia tiên)',
      category: 'Cúng định kỳ',
      occasion: 'Mùng 1 & ngày 15 Âm lịch hàng tháng',
      content:
        'Nam mô A Di Đà Phật! (3 lần)\n\n' +
        'Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n' +
        'Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n' +
        'Con kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần quân.\n' +
        'Con kính lạy ngài Bản gia Thổ địa Long Mạch Tôn thần.\n' +
        'Con kính lạy các ngài Ngũ phương, Ngũ thổ, Phúc đức chính thần.\n' +
        'Con kính lạy Tổ tiên nội ngoại họ ............\n\n' +
        'Hôm nay là ngày ...... tháng ...... năm ............\n' +
        'Tín chủ (chúng) con là: ..............................\n' +
        'Ngụ tại: .............................................\n\n' +
        'Hôm nay nhân ngày Mùng Một (hoặc ngày Rằm), tín chủ con thành tâm sắm sửa hương hoa, lễ vật, trà quả thắp nén tâm hương dâng lên trước án.\n' +
        'Kính mời chư vị Tôn thần, Tổ tiên nội ngoại giáng lâm trước án, chứng giám lòng thành, thụ hưởng lễ vật, phù hộ độ trì cho toàn gia chúng con mạnh khỏe, bình an, công việc hanh thông, vạn sự cát tường như ý.\n\n' +
        'Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin được phù hộ độ trì.\n' +
        'Nam mô A Di Đà Phật! (3 lần)'
    },
    {
      id: 'cung-gio',
      title: 'Văn khấn Cúng Giỗ (Gia tiên)',
      category: 'Giỗ chạp',
      occasion: 'Ngày giỗ người thân hàng năm',
      content:
        'Nam mô A Di Đà Phật! (3 lần)\n\n' +
        'Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n' +
        'Con kính lạy Đức Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n' +
        'Con kính lạy ngài Bản cảnh Thành Hoàng, ngài Bản xứ Thổ địa, ngài Bản gia Táo quân cùng chư vị Tôn thần.\n' +
        'Con kính lạy Cao Tằng Tổ Khảo, Cao Tằng Tổ Tỷ, Bá Thúc Huynh Đệ, Cô Di Tỷ Muội họ ............\n\n' +
        'Hôm nay là ngày ...... tháng ...... năm ............\n' +
        'Chính ngày húy nhật (kỵ nhật) của: ....................\n' +
        'Tín chủ con là: ......................................\n' +
        'Ngụ tại: .............................................\n\n' +
        'Nhân ngày giỗ của hương linh, chúng con cùng toàn thể con cháu kính nhớ công đức sinh thành dưỡng dục, thành tâm sửa biện lễ vật, hương hoa, cơm canh dâng lên trước án.\n' +
        'Cúi xin hương linh ............ cùng chư vị Tổ tiên nội ngoại thương xót cháu con, giáng lâm án tọa, chứng giám lòng thành, thụ hưởng lễ vật, phù hộ độ trì cho gia quyến luôn được bình an, mạnh khỏe, hòa thuận, hưng thịnh.\n\n' +
        'Nam mô A Di Đà Phật! (3 lần)'
    },
    {
      id: 'ong-cong-ong-tao',
      title: 'Văn khấn Ông Công Ông Táo (23 tháng Chạp)',
      category: 'Lễ Tết',
      occasion: 'Ngày 23 tháng Chạp Âm lịch',
      content:
        'Nam mô A Di Đà Phật! (3 lần)\n\n' +
        'Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n' +
        'Con kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần quân.\n\n' +
        'Tín chủ (chúng) con là: ..............................\n' +
        'Ngụ tại: .............................................\n\n' +
        'Hôm nay, ngày 23 tháng Chạp năm ............\n' +
        'Tín chủ con thành tâm sắp sửa hương hoa phẩm vật, xiêm hài áo mũ, kính dâng Tôn thần. Thắp nén tâm hương tín chủ con thành tâm kính bái.\n' +
        'Chúng con kính mời ngài Đông Trù Tư mệnh Táo phủ Thần quân hiển linh trước án hưởng thụ lễ vật.\n' +
        'Cúi xin Tôn thần gia ân xá tội cho mọi lỗi lầm trong năm qua gia chủ chúng con sai phạm. Xin Tôn thần ban phước lộc, phù hộ toàn gia chúng con già trẻ gái trai an khang thịnh vượng, vạn sự tốt lành.\n\n' +
        'Chúng con lễ bạc tâm thành, kính lễ cầu xin, mong Tôn thần phù hộ độ trì.\n' +
        'Nam mô A Di Đà Phật! (3 lần)'
    },
    {
      id: 'tat-nien',
      title: 'Văn khấn Cúng Tất Niên (Chiều 30 Tết)',
      category: 'Lễ Tết',
      occasion: 'Chiều ngày cuối cùng của năm Âm lịch',
      content:
        'Nam mô A Di Đà Phật! (3 lần)\n\n' +
        'Con kính lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n' +
        'Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n' +
        'Con kính lạy ngài Kim Niên Đương cai Thái Tuế chí đức Tôn thần.\n' +
        'Con kính lạy các ngài Bản cảnh Thành Hoàng, Bản xứ Thần linh, Bản gia Táo quân.\n' +
        'Con kính lạy các cụ Tổ khảo, Tổ tỷ, chư vị Hương linh nội ngoại họ ............\n\n' +
        'Hôm nay là ngày cuối năm ............ (năm cũ sắp qua, năm mới sắp đến).\n' +
        'Tín chủ con là: ......................................\n' +
        'Ngụ tại: .............................................\n\n' +
        'Trước án kính cẩn thưa trình: Đông tàn sắp hết, năm kiệt tháng cùng, xuân tiết gần kề, minh niên sắp tới. Hôm nay là chiều Tất niên, chúng con sửa biện hương hoa lễ vật, cơm canh dâng lên trước án.\n' +
        'Kính mời chư vị Tôn thần và Gia tiên nội ngoại về hưởng lễ Tất niên, tạ ơn một năm qua đã che chở bình an, và đón chào năm mới gia đạo an khang, tài lộc dồi dào, vạn sự hanh thông.\n\n' +
        'Nam mô A Di Đà Phật! (3 lần)'
    },
    {
      id: 'giao-thua',
      title: 'Văn khấn Giao Thừa (Ngoài trời & Trong nhà)',
      category: 'Lễ Tết',
      occasion: 'Đêm Giao thừa chuyển giao năm mới',
      content:
        'Nam mô A Di Đà Phật! (3 lần)\n\n' +
        'Kính lạy Đức Đương lai hạ sinh Di Lặc Tôn Phật.\n' +
        'Kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n' +
        'Kính lạy ngài Cựu Niên Đương cai Hành khiển, Cựu Niên Thái Tuế.\n' +
        'Kính lạy ngài Tân Niên Đương cai Hành khiển, Tân Niên Thái Tuế chí đức Tôn thần.\n\n' +
        'Nay là phút Giao thừa năm cũ ............ bước sang năm mới ............\n' +
        'Tín chủ con là: ......................................\n' +
        'Ngụ tại: .............................................\n\n' +
        'Nhân phút thiêng liêng giao thừa vừa tới, năm cũ qua đi, đón mừng năm mới, tam dương khai thái, vạn tượng canh tân. Chúng con thành tâm sửa biện hương hoa, lễ vật, trà quả, kính dâng tiễn ngài Cựu Niên và đón ngài Tân Niên.\n' +
        'Cúi xin chư vị Tôn thần thương xót ban ân, phù hộ độ trì cho gia đình chúng con một năm mới bình an, sức khỏe dồi dào, gia đạo êm ấm, làm ăn phát đạt, vạn sự tốt lành.\n\n' +
        'Nam mô A Di Đà Phật! (3 lần)'
    },
    {
      id: 'khai-truong',
      title: 'Văn khấn Khai Trương đầu năm / mở cửa hàng',
      category: 'Công việc',
      occasion: 'Ngày khai trương, mở hàng, khởi sự kinh doanh',
      content:
        'Nam mô A Di Đà Phật! (3 lần)\n\n' +
        'Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n' +
        'Con kính lạy Quan Đương niên Hành khiển Thái Tuế đức Tôn thần.\n' +
        'Con kính lạy các ngài Bản cảnh Thành Hoàng, Thổ địa, Táo quân, Tài thần, Phúc đức chính thần.\n\n' +
        'Tín chủ con là: ......................................\n' +
        'Hiện ngụ tại / Địa điểm kinh doanh: ...................\n\n' +
        'Hôm nay là ngày ...... tháng ...... năm ............\n' +
        'Chúng con chọn được ngày lành tháng tốt, sắm sửa lễ vật, hương hoa, trà quả, kính dâng trước án để làm lễ khai trương (mở hàng đầu năm).\n' +
        'Kính xin chư vị Tôn thần giáng lâm chứng giám, thụ hưởng lễ vật, phù hộ cho công việc kinh doanh của chúng con được buôn may bán đắt, khách hàng tấp nập, đối tác thuận hòa, tài lộc hanh thông, vạn sự cát tường.\n\n' +
        'Nam mô A Di Đà Phật! (3 lần)'
    },
    {
      id: 'nhap-trach',
      title: 'Văn khấn Nhập Trạch (Về nhà mới)',
      category: 'Gia đạo',
      occasion: 'Ngày chuyển về nhà mới',
      content:
        'Nam mô A Di Đà Phật! (3 lần)\n\n' +
        'Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n' +
        'Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n' +
        'Con kính lạy các ngài Thổ địa, Long mạch, Táo quân, Ngũ phương Phúc đức chính thần.\n\n' +
        'Tín chủ con là: ......................................\n' +
        'Hôm nay là ngày lành tháng tốt, ngày ...... tháng ...... năm ............\n' +
        'Chúng con sắm sửa hương hoa lễ vật, xin dọn về ngôi nhà mới tại địa chỉ: ....................\n\n' +
        'Kính xin chư vị Tôn thần cho phép gia đình chúng con được rước vong linh Gia tiên về đây thờ phụng, cư trú an lành.\n' +
        'Cúi xin các ngài phù hộ độ trì cho ngôi nhà mới được vượng khí dồi dào, gia đạo bình an, vợ chồng hòa thuận, con cái học hành tấn tới, tài lộc tăng tiến.\n\n' +
        'Nam mô A Di Đà Phật! (3 lần)'
    },
    {
      id: 'cung-xe',
      title: 'Văn khấn Cúng Xe mới / đầu năm',
      category: 'Đời sống',
      occasion: 'Mua xe mới hoặc cúng xe định kỳ cầu bình an',
      content:
        'Nam mô A Di Đà Phật! (3 lần)\n\n' +
        'Con kính lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n' +
        'Con kính lạy chư vị Tôn thần bản xứ.\n\n' +
        'Tín chủ con là: ......................................\n' +
        'Hôm nay là ngày ...... tháng ...... năm ............\n' +
        'Tín chủ con thành tâm sắm sửa lễ vật, hoa quả, trà nước, kính dâng lễ cúng chiếc xe mang biển kiểm soát: ............\n' +
        'Cúi xin chư vị Tôn thần chứng giám lòng thành, phù hộ cho xe luôn vận hành êm ái, thượng lộ bình an, đi đến nơi về đến chốn, gặp nhiều may mắn thuận lợi, tránh mọi rủi ro trắc trở trên mọi nẻo đường.\n\n' +
        'Nam mô A Di Đà Phật! (3 lần)'
    }
  ];

  /**
   * 3 loại Thước Lỗ Ban chuẩn phong thủy Việt Nam:
   * - 52.2cm (Thông thủy / cửa, lối đi, ô thoáng): 8 cung
   * - 42.9cm (Dương trạch / bếp, giường, bàn, bậc): 8 cung
   * - 38.8cm (Âm phần / bàn thờ, tủ thờ, mộ): 10 cung
   */
  var LOBAN_RULERS = {
    '52.2': {
      name: 'Thước Lỗ Ban 52.2cm (Thông thủy)',
      desc: 'Dùng đo khoảng không lọt sáng: cửa chính, cửa phòng, cửa sổ, ô thoáng.',
      lengthCm: 52.2,
      segments: [
        { name: 'Quý Nhân', good: true, meaning: 'Gặp người giúp đỡ, gia đạo hưng thịnh, con cái ngoan hiền.' },
        { name: 'Hiểm Họa', good: false, meaning: 'Dễ gặp trở ngại, hao tài, gia đạo bất an.' },
        { name: 'Thiên Tai', good: false, meaning: 'Hay ốm đau, rủi ro bất ngờ, không tốt cho sức khỏe.' },
        { name: 'Thiên Tài', good: true, meaning: 'May mắn bất ngờ, tài lộc dồi dào, con cháu hiển đạt.' },
        { name: 'Nhân Lộc', good: true, meaning: 'Phát tài phát lộc, sự nghiệp thuận lợi, giàu sang.' },
        { name: 'Cô Độc', good: false, meaning: 'Hao tổn tình cảm, dễ chia ly hoặc cô đơn.' },
        { name: 'Thiên Tặc', good: false, meaning: 'Đề phòng mất mát, thị phi, bệnh tật bất ngờ.' },
        { name: 'Tể Tướng', good: true, meaning: 'Hanh thông mọi mặt, quý nhân phù trợ, sinh quý tử.' }
      ]
    },
    '42.9': {
      name: 'Thước Lỗ Ban 42.9cm (Dương trạch)',
      desc: 'Dùng đo khối đặc nội thất: giường, tủ, bàn ghế, bếp, bậc cầu thang.',
      lengthCm: 42.9,
      segments: [
        { name: 'Tài', good: true, meaning: 'Tiền tài thịnh vượng, làm ăn phát đạt.' },
        { name: 'Bệnh', good: false, meaning: 'Dễ phát sinh ốm đau, bất lợi sức khỏe.' },
        { name: 'Ly', good: false, meaning: 'Xa cách, chia lìa, hao hụt tình cảm.' },
        { name: 'Nghĩa', good: true, meaning: 'Gia đình hòa thuận, gặp nhiều điều lành, nhân nghĩa.' },
        { name: 'Quan', good: true, meaning: 'Công danh rộng mở, thuận lợi thi cử và thăng tiến.' },
        { name: 'Nạn', good: false, meaning: 'Gặp điều không may, trở ngại, tai họa.' },
        { name: 'Hại', good: false, meaning: 'Dễ gặp thị phi, bất lợi về người hoặc của.' },
        { name: 'Bản', good: true, meaning: 'Vững vàng, tiền tài và sự nghiệp bền lâu.' }
      ]
    },
    '38.8': {
      name: 'Thước Lỗ Ban 38.8cm (Âm phần)',
      desc: 'Dùng đo đồ thờ cúng: bàn thờ, tủ thờ, khung ảnh, bài vị, phần mộ.',
      lengthCm: 38.8,
      segments: [
        { name: 'Đinh', good: true, meaning: 'Thêm phúc, thêm người, gia đạo thịnh vượng.' },
        { name: 'Hại', good: false, meaning: 'Bất lợi, dễ gặp khẩu thiệt, tổn hao.' },
        { name: 'Vượng', good: true, meaning: 'Phúc lộc dồi dào, thiên đức, hưng vượng.' },
        { name: 'Khổ', good: false, meaning: 'Vất vả, hao tài, gặp chuyện buồn phiền.' },
        { name: 'Nghĩa', good: true, meaning: 'Đại cát, phú quý, con cháu hiếu thảo.' },
        { name: 'Quan', good: true, meaning: 'Phú quý, tiến bảo, công danh hanh thông.' },
        { name: 'Tử', good: false, meaning: 'Không cát lành, nên tránh dùng cho đồ thờ.' },
        { name: 'Hưng', good: true, meaning: 'Đăng khoa, hưng vượng, quý tử, thêm đinh.' },
        { name: 'Thất', good: false, meaning: 'Hao tổn, tán tài, bất lợi gia đạo.' },
        { name: 'Tài', good: true, meaning: 'Nghênh phúc, lục hợp, tiến bảo, đại cát.' }
      ]
    }
  };

  function lookupLoBan(rulerKey, cm) {
    var ruler = LOBAN_RULERS[rulerKey];
    if (!ruler || !isFinite(cm) || cm <= 0) return null;
    var mod = cm % ruler.lengthCm;
    var segLen = ruler.lengthCm / ruler.segments.length;
    var idx = Math.floor(mod / segLen);
    if (idx >= ruler.segments.length) idx = ruler.segments.length - 1;
    var seg = ruler.segments[idx];
    return {
      rulerName: ruler.name,
      rulerDesc: ruler.desc,
      cm: cm,
      positionInRuler: mod,
      segment: seg,
      segmentIndex: idx + 1,
      totalSegments: ruler.segments.length
    };
  }

  global.ExtraData = {
    VAN_KHAN: VAN_KHAN,
    LOBAN_RULERS: LOBAN_RULERS,
    lookupLoBan: lookupLoBan
  };
})(window);

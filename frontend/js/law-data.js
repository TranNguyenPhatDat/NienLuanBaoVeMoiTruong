/**
 * Dữ liệu tra cứu mức xử phạt vi phạm hành chính về bảo vệ môi trường
 * Căn cứ: Nghị định số 45/2022/NĐ-CP ngày 07/07/2022 của Chính phủ
 * Lưu ý: Mức phạt dưới đây áp dụng đối với CÁ NHÂN. Đối với TỔ CHỨC, mức phạt tiền gấp 02 lần.
 */

window.ECO_LAW_PENALTIES = [
  // 1. RÁC THẢI SINH HOẠT & NƠI CÔNG CỘNG
  {
    id: 'rac-01',
    group: 'Rác thải sinh hoạt',
    article: 'Khoản 1 Điều 25',
    behavior: 'Vứt, thải, bỏ đầu, mẩu, tàn thuốc lá không đúng nơi quy định tại khu chung cư, thương mại, dịch vụ hoặc nơi công cộng',
    individualFine: '100.000đ – 150.000đ',
    orgFine: '200.000đ – 300.000đ',
    severity: 'Nhẹ',
    remedy: 'Buộc thu gom, bỏ đúng nơi quy định.'
  },
  {
    id: 'rac-02',
    group: 'Rác thải sinh hoạt',
    article: 'Khoản 2 Điều 25',
    behavior: 'Vứt, thải, bỏ rác thải, đổ nước thải không đúng nơi quy định tại khu chung cư, thương mại, dịch vụ hoặc nơi công cộng',
    individualFine: '500.000đ – 1.000.000đ',
    orgFine: '1.000.000đ – 2.000.000đ',
    severity: 'Trung bình',
    remedy: 'Buộc khôi phục lại tình trạng ban đầu; nếu gây ô nhiễm phải thực hiện biện pháp khắc phục.'
  },
  {
    id: 'rac-03',
    group: 'Rác thải sinh hoạt',
    article: 'Khoản 2 Điều 25',
    behavior: 'Vứt, thải rác thải sinh hoạt trên vỉa hè, lòng đường hoặc vào hệ thống thoát nước thải đô thị hoặc hệ thống thoát nước mặt; đổ nước thải không đúng quy định trên vỉa hè, lòng đường phố',
    individualFine: '1.000.000đ – 2.000.000đ',
    orgFine: '2.000.000đ – 4.000.000đ',
    severity: 'Cao',
    remedy: 'Buộc khôi phục tình trạng ban đầu, nạo vét khơi thông hệ thống thoát nước.'
  },
  {
    id: 'rac-04',
    group: 'Rác thải sinh hoạt',
    article: 'Khoản 1 Điều 26',
    behavior: 'Hộ gia đình, cá nhân không phân loại chất thải rắn sinh hoạt theo quy định; không sử dụng bao bì chứa chất thải rắn sinh hoạt theo quy định',
    individualFine: '500.000đ – 1.000.000đ',
    orgFine: 'Áp dụng cho hộ gia đình/cá nhân',
    severity: 'Trung bình',
    remedy: 'Buộc phân loại chất thải rắn sinh hoạt đúng quy định.'
  },
  {
    id: 'rac-05',
    group: 'Rác thải sinh hoạt',
    article: 'Khoản 3 Điều 25',
    behavior: 'Vận chuyển nguyên liệu, vật liệu không che chắn hoặc để rơi vãi ra môi trường trong khi tham gia giao thông',
    individualFine: '2.000.000đ – 4.000.000đ',
    orgFine: '4.000.000đ – 8.000.000đ',
    severity: 'Cao',
    remedy: 'Buộc thu gom, làm sạch tuyến đường bị rơi vãi.'
  },
  {
    id: 'rac-06',
    group: 'Rác thải sinh hoạt',
    article: 'Khoản 8 Điều 26',
    behavior: 'Chôn, lấp, đổ, thải chất thải rắn thông thường trái quy định về bảo vệ môi trường (từ 1.000 kg đến dưới 2.000 kg)',
    individualFine: '5.000.000đ – 10.000.000đ',
    orgFine: '10.000.000đ – 20.000.000đ',
    severity: 'Nghiêm trọng',
    remedy: 'Buộc khôi phục tình trạng ban đầu, chuyển giao chất thải cho đơn vị có chức năng xử lý.'
  },

  // 2. NƯỚC THẢI & KÊNH RẠCH
  {
    id: 'nuoc-01',
    group: 'Nước thải & Nguồn nước',
    article: 'Khoản 1 Điều 18',
    behavior: 'Xả nước thải vượt quy chuẩn kỹ thuật về chất thải dưới 1,1 lần (trường hợp thải lượng nước thải nhỏ hơn 05 m³/ngày)',
    individualFine: 'Cảnh cáo / 300.000đ – 500.000đ',
    orgFine: '600.000đ – 1.000.000đ',
    severity: 'Nhẹ',
    remedy: 'Buộc thực hiện các biện pháp khắc phục tình trạng ô nhiễm môi trường.'
  },
  {
    id: 'nuoc-02',
    group: 'Nước thải & Nguồn nước',
    article: 'Khoản 2 Điều 18',
    behavior: 'Xả nước thải vượt quy chuẩn kỹ thuật từ 1,1 lần đến dưới 1,5 lần (thải lượng từ 10 m³/ngày đến dưới 20 m³/ngày)',
    individualFine: '10.000.000đ – 15.000.000đ',
    orgFine: '20.000.000đ – 30.000.000đ',
    severity: 'Nghiêm trọng',
    remedy: 'Buộc xử lý nước thải đạt quy chuẩn kỹ thuật trước khi xả ra kênh rạch, sông Tiền.'
  },
  {
    id: 'nuoc-03',
    group: 'Nước thải & Nguồn nước',
    article: 'Khoản 4 Điều 18',
    behavior: 'Xả nước thải vượt quy chuẩn kỹ thuật từ 03 lần đến dưới 05 lần (thải lượng từ 20 m³/ngày đến dưới 40 m³/ngày)',
    individualFine: '50.000.000đ – 70.000.000đ',
    orgFine: '100.000.000đ – 140.000.000đ',
    severity: 'Khẩn cấp',
    remedy: 'Đình chỉ hoạt động gây ô nhiễm; buộc khôi phục môi trường nước bị ô nhiễm.'
  },

  // 3. KHÍ THẢI, ĐỐT RÁC & MÙI HÔI
  {
    id: 'khi-01',
    group: 'Khí thải & Đốt rác',
    article: 'Khoản 1 Điều 41',
    behavior: 'Đốt ngoài trời phụ phẩm từ cây trồng cạnh khu vực dân cư, sân bay, các tuyến giao thông chính gây khói bụi cản trở tầm nhìn, ô nhiễm không khí',
    individualFine: '2.500.000đ – 3.000.000đ',
    orgFine: '5.000.000đ – 6.000.000đ',
    severity: 'Cao',
    remedy: 'Buộc chấm dứt ngay hành vi đốt ngoài trời, dập tắt nguồn khói.'
  },
  {
    id: 'khi-02',
    group: 'Khí thải & Đốt rác',
    article: 'Khoản 2 Điều 20',
    behavior: 'Thải bụi, khí thải vượt quy chuẩn kỹ thuật về chất thải từ 1,1 lần đến dưới 1,5 lần (lưu lượng dưới 500 m³/giờ)',
    individualFine: '5.000.000đ – 10.000.000đ',
    orgFine: '10.000.000đ – 20.000.000đ',
    severity: 'Nghiêm trọng',
    remedy: 'Buộc lắp đặt, vận hành hệ thống xử lý khí thải đạt quy chuẩn.'
  },

  // 4. TIẾNG ỒN & ĐỘ RUNG
  {
    id: 'on-01',
    group: 'Tiếng ồn & Độ rung',
    article: 'Khoản 1 Điều 22',
    behavior: 'Gây tiếng ồn vượt quy chuẩn kỹ thuật về tiếng ồn từ 02 dBA đến dưới 05 dBA',
    individualFine: '1.000.000đ – 5.000.000đ',
    orgFine: '2.000.000đ – 10.000.000đ',
    severity: 'Trung bình',
    remedy: 'Buộc thực hiện biện pháp giảm thiểu tiếng ồn đạt quy chuẩn kỹ thuật.'
  },
  {
    id: 'on-02',
    group: 'Tiếng ồn & Độ rung',
    article: 'Khoản 2 Điều 22',
    behavior: 'Gây tiếng ồn vượt quy chuẩn kỹ thuật về tiếng ồn từ 05 dBA đến dưới 10 dBA',
    individualFine: '5.000.000đ – 20.000.000đ',
    orgFine: '10.000.000đ – 40.000.000đ',
    severity: 'Cao',
    remedy: 'Buộc thực hiện biện pháp cách âm, giảm thiểu tiếng ồn.'
  },
  {
    id: 'on-03',
    group: 'Tiếng ồn & Độ rung',
    article: 'Khoản 4 Điều 22',
    behavior: 'Gây tiếng ồn vượt quy chuẩn kỹ thuật về tiếng ồn từ 15 dBA đến dưới 20 dBA',
    individualFine: '40.000.000đ – 60.000.000đ',
    orgFine: '80.000.000đ – 120.000.000đ',
    severity: 'Nghiêm trọng',
    remedy: 'Đình chỉ hoạt động gây tiếng ồn từ 03 đến 06 tháng.'
  },

  // 5. CHẤT THẢI NGUY HẠI
  {
    id: 'nguyhai-01',
    group: 'Chất thải nguy hại',
    article: 'Khoản 7 Điều 29',
    behavior: 'Chôn, lấp, đổ, thải chất thải nguy hại trái quy định về bảo vệ môi trường (dưới 100 kg)',
    individualFine: '20.000.000đ – 30.000.000đ',
    orgFine: '40.000.000đ – 60.000.000đ',
    severity: 'Khẩn cấp',
    remedy: 'Buộc thu gom, xử lý chất thải nguy hại và phục hồi môi trường.'
  }
];
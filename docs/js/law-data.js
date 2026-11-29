/**
 * Dữ liệu tra cứu mức xử phạt vi phạm hành chính về bảo vệ môi trường
 * Căn cứ: Nghị định số 412/2026/NĐ-CP, hiệu lực từ ngày 14/11/2026
 * Theo khoản 2 Điều 6, mức phạt của tổ chức bằng 02 lần mức phạt của cá nhân.
 */

window.ECO_LAW_PENALTIES = [
  // 1. RÁC THẢI SINH HOẠT & NƠI CÔNG CỘNG
  {
    id: 'rac-01',
    group: 'Rác thải sinh hoạt',
    article: 'Điểm a khoản 2 Điều 25',
    plainMeaning: 'Bỏ tàn thuốc ở khu chung cư, khu thương mại hoặc nơi công cộng.',
    behavior: 'Vứt, thải, bỏ đầu, mẩu, tàn thuốc lá không đúng nơi quy định tại khu chung cư, thương mại, dịch vụ hoặc nơi công cộng.',
    individualFine: '100.000đ – 130.000đ',
    orgFine: '200.000đ – 260.000đ',
    severity: 'Nhẹ',
    remedy: 'Khoản 7 Điều 25 không nêu biện pháp khắc phục riêng cho hành vi này.'
  },
  {
    id: 'rac-02',
    group: 'Rác thải sinh hoạt',
    article: 'Điểm c khoản 2 Điều 25',
    plainMeaning: 'Vứt rác hoặc đổ nước thải sai nơi quy định ở khu dân cư, khu dịch vụ hay nơi công cộng.',
    behavior: 'Vứt, thải, bỏ rác hoặc đổ nước thải không đúng nơi quy định tại khu chung cư, thương mại, dịch vụ hoặc nơi công cộng; không thuộc trường hợp tại điểm d.',
    individualFine: '500.000đ – 1.000.000đ',
    orgFine: '1.000.000đ – 2.000.000đ',
    severity: 'Trung bình',
    remedy: 'Buộc khôi phục tình trạng môi trường ban đầu; nếu gây ô nhiễm thì phải khắc phục tình trạng ô nhiễm (điểm a khoản 7 Điều 25).'
  },
  {
    id: 'rac-03',
    group: 'Rác thải sinh hoạt',
    article: 'Điểm d khoản 2 Điều 25',
    plainMeaning: 'Vứt rác trên đường, xuống cống hoặc đổ rác sinh hoạt xuống ao, hồ, kênh, rạch, sông, suối, biển.',
    behavior: 'Vứt rác trên vỉa hè, lòng đường, vào hệ thống thoát nước hoặc thải bỏ rác sinh hoạt xuống ao, hồ, kênh, rạch, sông, suối, biển; hoặc đổ nước thải sai quy định trên vỉa hè, lòng đường.',
    individualFine: '1.000.000đ – 2.000.000đ',
    orgFine: '2.000.000đ – 4.000.000đ',
    severity: 'Cao',
    remedy: 'Buộc khôi phục hoặc phục hồi môi trường; nếu gây ô nhiễm thì phải khắc phục tình trạng ô nhiễm (điểm a khoản 7 Điều 25).'
  },
  {
    id: 'rac-04',
    group: 'Rác thải sinh hoạt',
    article: 'Khoản 1 Điều 27',
    plainMeaning: 'Không phân loại rác sinh hoạt theo hướng dẫn của địa phương hoặc không dùng bao bì đúng quy định.',
    behavior: 'Áp dụng với hộ gia đình, cá nhân và các cơ sở thuộc khoản 1 có lượng rác sinh hoạt dưới 300 kg/ngày; không phân loại theo quy định của chính quyền địa phương hoặc không dùng bao bì chứa rác đúng quy định.',
    individualFine: '500.000đ – 1.000.000đ',
    orgFine: '1.000.000đ – 2.000.000đ',
    severity: 'Trung bình',
    remedy: 'Điều 27 không nêu biện pháp khắc phục riêng cho hành vi tại khoản 1.'
  },
  {
    id: 'rac-05',
    group: 'Rác thải sinh hoạt',
    article: 'Khoản 3 Điều 25',
    plainMeaning: 'Chở nguyên liệu/vật liệu không che chắn khiến chúng rơi vãi ra đường hoặc môi trường.',
    behavior: 'Vận chuyển nguyên liệu, vật liệu không che chắn hoặc để rơi vãi ra môi trường khi tham gia giao thông.',
    individualFine: '2.000.000đ – 4.000.000đ',
    orgFine: '4.000.000đ – 8.000.000đ',
    severity: 'Cao',
    remedy: 'Buộc khôi phục hoặc phục hồi môi trường; nếu gây ô nhiễm thì phải khắc phục tình trạng ô nhiễm (điểm a khoản 7 Điều 25).'
  },
  {
    id: 'rac-06',
    group: 'Rác thải sinh hoạt',
    article: 'Điểm a khoản 5 Điều 27',
    plainMeaning: 'Chôn, đổ, đốt hoặc giao rác sinh hoạt cho đơn vị không có chức năng xử lý (dưới 1.000 kg).',
    behavior: 'Chuyển giao, cho, bán, tiếp nhận hoặc chôn, lấp, đổ, thải, đốt chất thải rắn sinh hoạt trái quy định dưới 1.000 kg; trừ trường hợp có dấu hiệu tội phạm về môi trường.',
    individualFine: '2.000.000đ – 5.000.000đ',
    orgFine: '4.000.000đ – 10.000.000đ',
    severity: 'Nghiêm trọng',
    remedy: 'Buộc khôi phục tình trạng môi trường ban đầu và khắc phục ô nhiễm nếu có (điểm a, c khoản 10 Điều 27).'
  },

  // 2. NƯỚC THẢI & KÊNH RẠCH
  {
    id: 'nuoc-01',
    group: 'Nước thải & Nguồn nước',
    article: 'Điểm a khoản 2 Điều 18',
    plainMeaning: 'Xả nước thải vượt chuẩn ở mức thấp, với lưu lượng dưới 5 m³/ngày.',
    behavior: 'Vượt quy chuẩn từ 1,1 đến dưới 1,5 lần; hoặc vượt dưới 1,1 lần nhưng tái phạm/vi phạm nhiều lần; lưu lượng dưới 5 m³ trong 24 giờ.',
    individualFine: '300.000đ – 500.000đ',
    orgFine: '600.000đ – 1.000.000đ',
    severity: 'Nhẹ',
    remedy: 'Nếu gây ô nhiễm, buộc khắc phục và rà soát, cải tạo, nâng cấp công trình xử lý; có thể phải trả chi phí giám định/đo đạc (khoản 9 Điều 18).'
  },
  {
    id: 'nuoc-02',
    group: 'Nước thải & Nguồn nước',
    article: 'Điểm c khoản 2 Điều 18',
    plainMeaning: 'Cùng mức vượt chuẩn thấp, nhưng lưu lượng xả từ 10 đến dưới 20 m³/ngày.',
    behavior: 'Vượt quy chuẩn từ 1,1 đến dưới 1,5 lần; hoặc vượt dưới 1,1 lần nhưng tái phạm/vi phạm nhiều lần; lưu lượng từ 10 đến dưới 20 m³ trong 24 giờ.',
    individualFine: '2.000.000đ – 5.000.000đ',
    orgFine: '4.000.000đ – 10.000.000đ',
    severity: 'Nghiêm trọng',
    remedy: 'Nếu gây ô nhiễm, buộc khắc phục và rà soát, cải tạo, nâng cấp công trình xử lý; có thể phải trả chi phí giám định/đo đạc (khoản 9 Điều 18).'
  },
  {
    id: 'nuoc-03',
    group: 'Nước thải & Nguồn nước',
    article: 'Điểm d khoản 4 Điều 18',
    plainMeaning: 'Xả nước thải vượt chuẩn từ 3 đến dưới 5 lần, lưu lượng từ 20 đến dưới 40 m³/ngày.',
    behavior: 'Xả nước thải vượt quy chuẩn từ 3 đến dưới 5 lần; lưu lượng từ 20 đến dưới 40 m³ trong 24 giờ.',
    individualFine: '50.000.000đ – 100.000.000đ',
    orgFine: '100.000.000đ – 200.000.000đ',
    severity: 'Khẩn cấp',
    remedy: 'Nếu gây ô nhiễm, buộc khắc phục và rà soát, cải tạo, nâng cấp công trình xử lý; có thể phải trả chi phí giám định/đo đạc (khoản 9 Điều 18).'
  },

  // 3. KHÍ THẢI, ĐỐT RÁC & MÙI HÔI
  {
    id: 'khi-01',
    group: 'Khí thải & Đốt rác',
    article: 'Khoản 1 Điều 42',
    plainMeaning: 'Đốt phụ phẩm cây trồng ngoài trời gần khu dân cư, sân bay hoặc đường giao thông chính.',
    behavior: 'Đốt ngoài trời phụ phẩm từ cây trồng cạnh khu vực dân cư, sân bay hoặc các tuyến giao thông chính.',
    individualFine: '3.000.000đ – 5.000.000đ',
    orgFine: '6.000.000đ – 10.000.000đ',
    severity: 'Cao',
    remedy: 'Khoản 7 Điều 42 không nêu biện pháp khắc phục riêng cho hành vi tại khoản 1.'
  },
  {
    id: 'khi-02',
    group: 'Khí thải & Đốt rác',
    article: 'Điểm a khoản 2 Điều 20',
    plainMeaning: 'Xả bụi/khí thải vượt chuẩn mức thấp, lưu lượng dưới 500 Nm³/giờ.',
    behavior: 'Vượt quy chuẩn từ 1,1 đến dưới 1,5 lần; hoặc vượt dưới 1,1 lần nhưng tái phạm/vi phạm nhiều lần; lưu lượng dưới 500 Nm³/giờ.',
    individualFine: '5.000.000đ – 10.000.000đ',
    orgFine: '10.000.000đ – 20.000.000đ',
    severity: 'Nghiêm trọng',
    remedy: 'Nếu gây ô nhiễm, buộc khắc phục và rà soát, cải tạo, nâng cấp công trình xử lý; có thể phải trả chi phí giám định/đo đạc (khoản 8 Điều 20).'
  },

  // 4. TIẾNG ỒN & ĐỘ RUNG
  {
    id: 'on-01',
    group: 'Tiếng ồn & Độ rung',
    article: 'Khoản 2 Điều 22',
    plainMeaning: 'Gây tiếng ồn vượt chuẩn từ 2 đến dưới 5 dBA.',
    behavior: 'Gây tiếng ồn vượt quy chuẩn kỹ thuật từ 02 dBA đến dưới 05 dBA.',
    individualFine: '1.000.000đ – 5.000.000đ',
    orgFine: '2.000.000đ – 10.000.000đ',
    severity: 'Trung bình',
    remedy: 'Buộc giảm tiếng ồn đạt quy chuẩn; có thể phải trả chi phí giám định/đo đạc theo quyết định xử phạt (khoản 12 Điều 22).'
  },
  {
    id: 'on-02',
    group: 'Tiếng ồn & Độ rung',
    article: 'Khoản 3 Điều 22',
    plainMeaning: 'Gây tiếng ồn vượt chuẩn từ 5 đến dưới 10 dBA.',
    behavior: 'Gây tiếng ồn vượt quy chuẩn kỹ thuật từ 05 dBA đến dưới 10 dBA.',
    individualFine: '5.000.000đ – 20.000.000đ',
    orgFine: '10.000.000đ – 40.000.000đ',
    severity: 'Cao',
    remedy: 'Buộc giảm tiếng ồn đạt quy chuẩn; có thể phải trả chi phí giám định/đo đạc theo quyết định xử phạt (khoản 12 Điều 22).'
  },
  {
    id: 'on-03',
    group: 'Tiếng ồn & Độ rung',
    article: 'Khoản 5 Điều 22',
    plainMeaning: 'Gây tiếng ồn vượt chuẩn từ 15 đến dưới 20 dBA.',
    behavior: 'Gây tiếng ồn vượt quy chuẩn kỹ thuật từ 15 dBA đến dưới 20 dBA.',
    individualFine: '40.000.000đ – 60.000.000đ',
    orgFine: '80.000.000đ – 120.000.000đ',
    severity: 'Nghiêm trọng',
    remedy: 'Buộc giảm tiếng ồn đạt quy chuẩn; có thể phải trả chi phí giám định/đo đạc theo quyết định xử phạt (khoản 12 Điều 22).',
    additionalPenalty: 'Có thể đình chỉ hoạt động gây ô nhiễm tiếng ồn từ 03 đến 06 tháng (điểm a khoản 11 Điều 22).'
  },

  // 5. CHẤT THẢI NGUY HẠI
  {
    id: 'nguyhai-01',
    group: 'Chất thải nguy hại',
    article: 'Điểm a khoản 7 Điều 30',
    plainMeaning: 'Chôn, đổ, thải hoặc đốt trái phép dưới 100 kg chất thải nguy hại.',
    behavior: 'Chôn, lấp, đổ, thải hoặc đốt dưới 100 kg chất thải nguy hại trái quy định; trừ trường hợp có dấu hiệu tội phạm về môi trường.',
    individualFine: '100.000.000đ – 150.000.000đ',
    orgFine: '200.000.000đ – 300.000.000đ',
    severity: 'Khẩn cấp',
    remedy: 'Buộc khôi phục tình trạng môi trường ban đầu và khắc phục ô nhiễm nếu có (khoản 9 Điều 30).',
    additionalPenalty: 'Đình chỉ hoạt động cơ sở từ 06 đến 12 tháng và tịch thu phương tiện vi phạm (khoản 8 Điều 30).'
  }
];
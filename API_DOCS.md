# Tài liệu REST API - Hệ thống MT Xanh & Cuộc sống

- **Base URL:** `http://localhost:5000/api/v1`
- **Định dạng dữ liệu:** `application/json`
- **Upload ảnh:** `multipart/form-data`
- **Cơ sở dữ liệu:** Microsoft SQL Server
- **Xác thực:** `Authorization: Bearer <token>`

## 1. Trạng thái máy chủ

### Kiểm tra API

- **Endpoint:** `GET http://localhost:5000/`
- **Mô tả:** Kiểm tra backend đang hoạt động.

**Phản hồi `200 OK`:**

```json
{
  "message": "API Báo cáo Ô nhiễm Môi trường đang hoạt động!"
}
```

---

## 2. Xác thực

### 2.1. Đăng ký tài khoản người dân

- **Endpoint:** `POST /auth/register`
- **Authorization:** Không bắt buộc

**Body:**

```json
{
  "full_name": "Nguyễn Văn An",
  "email": "nguyenvanan@gmail.com",
  "phone": "0912345678",
  "password": "123456"
}
```

**Phản hồi `201 Created`:**

```json
{
  "message": "Đăng ký tài khoản thành công!"
}
```

**Lỗi:**

- `400`: Thiếu họ tên, email hoặc mật khẩu; email đã tồn tại.
- `500`: Lỗi truy vấn SQL Server.

### 2.2. Đăng nhập

- **Endpoint:** `POST /auth/login`
- **Authorization:** Không bắt buộc

**Body:**

```json
{
  "email": "admin@mtxanh.gov.vn",
  "password": "123456"
}
```

**Phản hồi `200 OK`:**

```json
{
  "message": "Đăng nhập thành công!",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "full_name": "Quản trị viên Hệ thống",
    "email": "admin@mtxanh.gov.vn",
    "role": "Người dân"
  }
}
```

**Lưu ý:** Token có thời hạn 24 giờ.

**Lỗi:**

- `400`: Thiếu email hoặc mật khẩu.
- `401`: Email hoặc mật khẩu không đúng.
- `500`: Lỗi truy vấn SQL Server.

---

## 3. Upload hình ảnh

### Upload ảnh hiện trường hoặc ảnh nghiệm thu

- **Endpoint:** `POST /upload`
- **Authorization:** Không bắt buộc
- **Content-Type:** `multipart/form-data`

**Form Data:**

| Tên trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---:|---|
| `image` | File | Có | JPG, PNG hoặc WEBP, tối đa 10 MB |

**Phản hồi `200 OK`:**

```json
{
  "success": true,
  "imageUrl": "http://localhost:5000/images/uploads/1732880000000-123456.jpg",
  "relativePath": "/images/uploads/1732880000000-123456.jpg"
}
```

**Lỗi:**

- `400`: Chưa chọn tệp hoặc tệp không phải hình ảnh.
- `500`: Không thể lưu tệp.

---

## 4. Phản ánh ô nhiễm

### 4.1. Lấy danh sách phản ánh

- **Endpoint:** `GET /reports`
- **Authorization:** Không bắt buộc

**Query parameters:**

| Tham số | Kiểu | Ví dụ | Mô tả |
|---|---|---|---|
| `status` | string | `PENDING` | Lọc trạng thái; hỗ trợ cả mã tiếng Anh và tên tiếng Việt |
| `pollution_type_id` | integer | `1` | Lọc theo mã loại ô nhiễm |
| `severity_level` | string | `HIGH` | Lọc mức độ; hỗ trợ cả mã tiếng Anh và tên tiếng Việt |
| `search` | string | `Cao Lãnh` | Tìm trong tiêu đề, địa chỉ và mô tả |

**Mapping trạng thái:**

- `PENDING`: Chờ tiếp nhận
- `ACCEPTED`: Đã tiếp nhận
- `VERIFIED`: Đã xác minh
- `PROCESSING`: Đang xử lý
- `COMPLETED`: Hoàn thành
- `REJECTED`: Từ chối

**Mapping mức độ:**

- `LOW`: Thấp
- `MEDIUM`: Trung bình
- `HIGH`: Nghiêm trọng
- `CRITICAL`: Khẩn cấp

**Phản hồi `200 OK`:**

```json
[
  {
    "id": 101,
    "title": "Tập kết rác thải sinh hoạt ven kênh",
    "description": "Rác tồn đọng nhiều ngày gây mùi hôi.",
    "severity_level": "Nghiêm trọng",
    "latitude": 10.4562,
    "longitude": 105.6318,
    "address_text": "Phường Cao Lãnh, Đồng Tháp",
    "status": "Đang xử lý",
    "created_at": "2026-11-28T08:30:00.000Z",
    "updated_at": "2026-11-29T02:10:00.000Z",
    "pollution_type_id": 1,
    "pollution_type_name": "Rác thải",
    "citizen_name": "Nguyễn Văn An",
    "assigned_officer_name": "Cán bộ Môi trường",
    "thumbnail": "http://localhost:5000/images/uploads/anh-hien-truong-1.jpg"
  }
]
```

### 4.2. Lấy chi tiết một phản ánh

- **Endpoint:** `GET /reports/:id`
- **Authorization:** Không bắt buộc

**Phản hồi `200 OK`:**

```json
{
  "id": 101,
  "title": "Tập kết rác thải sinh hoạt ven kênh",
  "description": "Rác tồn đọng nhiều ngày gây mùi hôi.",
  "severity_level": "Nghiêm trọng",
  "latitude": 10.4562,
  "longitude": 105.6318,
  "address_text": "Phường Cao Lãnh, Đồng Tháp",
  "status": "Đang xử lý",
  "assigned_to": 3,
  "created_at": "2026-11-28T08:30:00.000Z",
  "updated_at": "2026-11-29T02:10:00.000Z",
  "pollution_type_name": "Rác thải",
  "citizen_name": "Nguyễn Văn An",
  "assigned_officer_name": "Cán bộ Môi trường",
  "images": [
    {
      "id": 12,
      "image_url": "http://localhost:5000/images/uploads/anh-hien-truong-1.jpg",
      "image_type": "Trước xử lý"
    }
  ],
  "logs": [
    {
      "id": 8,
      "status_from": "Chờ tiếp nhận",
      "status_to": "Đang xử lý",
      "note": "Đã tiếp nhận và phân công đơn vị.",
      "created_at": "2026-11-29T02:10:00.000Z",
      "updated_by_name": "Cán bộ Môi trường"
    }
  ]
}
```

**Lỗi:** `404` khi không tìm thấy phản ánh.

### 4.3. Tạo phản ánh mới

- **Endpoint:** `POST /reports`
- **Authorization:** Bắt buộc

**Body:**

```json
{
  "pollution_type_id": 1,
  "title": "Xả nước thải chưa qua xử lý xuống kênh",
  "description": "Nước kênh đổi màu đen và bốc mùi.",
  "severity_level": "HIGH",
  "latitude": 10.4315,
  "longitude": 105.6124,
  "address_text": "Xã Tân Thuận Đông, TP. Cao Lãnh",
  "image_url": "http://localhost:5000/images/uploads/1732880000000-123456.jpg"
}
```

**Phản hồi `201 Created`:**

```json
{
  "message": "Gửi phản ánh thành công!",
  "reportId": 102
}
```

**Lỗi:** `401` thiếu token; `403` token sai hoặc hết hạn; `500` lỗi lưu SQL Server.

### 4.4. Cập nhật tiến độ xử lý

- **Endpoint:** `PATCH /reports/:id/status`
- **Authorization:** Bắt buộc

**Body:**

```json
{
  "status": "COMPLETED",
  "assigned_to": 3,
  "note": "Đã thu gom rác và lập biên bản.",
  "after_image_url": "http://localhost:5000/images/uploads/nghiem-thu-102.jpg"
}
```

**Phản hồi `200 OK`:**

```json
{
  "message": "Cập nhật tiến độ xử lý thành công!"
}
```

**Lỗi:** `404` không tìm thấy phản ánh; `401` thiếu token; `403` token không hợp lệ.

### 4.5. Lấy thống kê tổng quan

- **Endpoint:** `GET /reports/stats`
- **Authorization:** Không bắt buộc

**Phản hồi `200 OK`:**

```json
{
  "byStatus": [
    {
      "status": "Hoàn thành",
      "count": 12
    }
  ],
  "byType": [
    {
      "name": "Rác thải",
      "count": 8
    }
  ],
  "avgResolutionHours": 18.5
}
```

---

## 5. Tin tức môi trường

### 5.1. Lấy danh sách tin tức

- **Endpoint:** `GET /news`
- **Authorization:** Không bắt buộc

**Query parameters:**

| Tham số | Kiểu | Mô tả |
|---|---|---|
| `refresh=1` | string | Buộc làm mới dữ liệu trực tiếp từ nguồn báo chí |

Không có tham số: API sử dụng cache tối đa 20 phút.

**Phản hồi `200 OK`:**

```json
{
  "updated_at": "2026-11-29T12:20:00.000Z",
  "total": 12,
  "articles": [
    {
      "source": "Báo Đồng Tháp - Môi trường",
      "title": "Khắc phục tình trạng ô nhiễm rác thải tại các tuyến kênh",
      "link": "https://baodongthap.vn/moi-truong/bai-viet.html",
      "summary": "Ngành chức năng ra quân thu gom rác thải.",
      "image": "https://baodongthap.vn/images/bai-viet.jpg",
      "pubDate": "2026-11-29T07:00:00.000Z"
    }
  ]
}
```

Khi trả dữ liệu từ cache, phản hồi có thêm trường `cached: true`.

**Nguồn RSS hiện được hỗ trợ:** VnExpress, Tuổi Trẻ, Báo Đồng Tháp và PLO.

---

## 6. Phân tích hình ảnh bằng AI

### 6.1. Phân tích cảnh ô nhiễm

- **Endpoint:** `POST /ai/analyze-scene`
- **Authorization:** Không bắt buộc

**Body:**

```json
{
  "prompt": "Hãy phân tích loại ô nhiễm trong ảnh và đề xuất mức độ.",
  "imageBase64": "/9j/4AAQSkZJRgABAQAAAQ...",
  "mimeType": "image/jpeg"
}
```

**Giới hạn:** Prompt tối đa 12.000 ký tự; chuỗi Base64 tối đa khoảng 8 MB; ảnh hỗ trợ JPEG, PNG hoặc WEBP.

Backend xác minh ảnh có dấu hiệu ô nhiễm môi trường trước khi trả phân tích. Prompt yêu cầu phân tích của client không thể bỏ qua bước xác minh này.

**Phản hồi `200 OK` (ảnh hợp lệ):**

Kết quả được OpenRouter trả về dưới dạng JSON. Cấu trúc phụ thuộc prompt và model, ví dụ:

```json
{
  "isValidPollutionImage": true,
  "category": "Ô nhiễm rác thải",
  "severity": "Trung bình",
  "headline": "Rác thải tồn đọng ven đường",
  "observation": "Ảnh ghi nhận rác thải tập kết ven đường."
}
```

**Lỗi:**

- `400`: Prompt, ảnh Base64 hoặc MIME type không hợp lệ.
- `422`: Ảnh không liên quan đến ô nhiễm môi trường hoặc không có dấu hiệu ô nhiễm rõ ràng (`code: INVALID_POLLUTION_IMAGE`).
- `502`: OpenRouter trả dữ liệu không hợp lệ hoặc không kết nối được.
- `503`: Thiếu `OPENROUTER_API_KEY`.

---

## 7. Bảng mã lỗi chung

| Mã trạng thái | Ý nghĩa |
|---:|---|
| `200` | Yêu cầu thành công |
| `201` | Tạo tài khoản hoặc phản ánh thành công |
| `400` | Dữ liệu gửi lên không hợp lệ |
| `401` | Thiếu token đăng nhập |
| `403` | Token không hợp lệ hoặc đã hết hạn |
| `404` | Không tìm thấy tài nguyên |
| `422` | Ảnh không phù hợp để phân tích ô nhiễm |
| `502` | Dịch vụ AI hoặc dịch vụ báo chí trả dữ liệu lỗi |
| `503` | Thiếu cấu hình dịch vụ bên ngoài |
| `500` | Lỗi máy chủ hoặc cơ sở dữ liệu |

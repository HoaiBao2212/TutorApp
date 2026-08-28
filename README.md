# TutorApp

Ứng dụng kết nối học sinh và gia sư, xây dựng bằng Expo Router 57 và Supabase.

## Chạy ứng dụng

1. Cài thư viện:

   ```bash
   npm install
   ```

2. Tạo file `.env` từ `.env.example` và điền URL cùng publishable key của dự án Supabase.

3. Chạy ứng dụng:

   ```bash
   npx expo start
   ```

## Backend Supabase

Chạy migration theo thứ tự trong thư mục `supabase/migrations`:

1. `202608250000_create_profiles.sql`
2. `202608250001_create_tutor_profiles.sql`

Migration cung cấp:

- bảng `profiles` liên kết `auth.users`;
- trigger tự tạo profile khi đăng ký;
- role `student` và `tutor`;
- bảng `tutor_profiles` và các index tìm kiếm theo môn/cấp học;
- trigger tự cập nhật `updated_at`;
- RLS cho phép đọc hồ sơ sau đăng nhập và chỉ gia sư được ghi hồ sơ của chính mình.

Dự án Supabase hiện tại đã được bổ sung các cột `headline`, `subjects`, `teaching_levels` và hai GIN index tương ứng.

## Kiểm tra mã nguồn

```bash
npx tsc --noEmit
npx expo lint
npx expo export --platform web
```

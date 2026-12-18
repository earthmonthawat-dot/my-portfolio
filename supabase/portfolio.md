# เปิดใช้งานบัญชี Portfolio

1. ใน Supabase SQL Editor รัน [portfolio.sql](./portfolio.sql) ก่อนเปิดใช้ฐานข้อมูลจริง ตารางนี้ใช้ผ่าน API ฝั่งเซิร์ฟเวอร์เท่านั้น
2. ตั้งค่า NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_ANON_KEY ให้ตรงกับโปรเจกต์ ตั้ง SUPABASE_SERVICE_ROLE_KEY และ PORTFOLIO_CLOUD=true ฝั่งเซิร์ฟเวอร์เท่านั้น หากไม่ได้เปิด cloud โหมด dev เก็บข้อมูลแยกใน .data ส่วน production จะปฏิเสธการใช้ระบบสมาชิก
3. ตั้ง PORTFOLIO_ADMIN_EMAIL ฝั่งเซิร์ฟเวอร์เป็นอีเมลเจ้าของที่ยืนยันได้ คงการยืนยันอีเมลใน Supabase ไว้เสมอ เมื่อล็อกอินครั้งแรกระบบจะผูก UUID ใน config/admin ของฐานข้อมูลนั้น ตรวจ User ID ในหน้าบัญชีแล้วกำหนด PORTFOLIO_ADMIN_UUID เพื่อระบุบัญชีโดยตรงได้ หากกำหนดทั้งสองค่าต้องตรงทั้งคู่ ตั้ง VISIT_LOG_ADMIN_KEY สำหรับรหัสชั้นที่สองของ Activity Log
4. ใน Authentication → URL Configuration เพิ่ม http://localhost:3177/account และ https://my-portfolio-one-green-58.vercel.app/account ใน Redirect URLs Guest เข้าใช้งานด้วย Username โดยไม่ต้องใช้อีเมล
5. เปิด Google ใน Authentication → Providers ใส่ Client ID และ Client Secret ใน Supabase และเพิ่ม callback URL ที่ Supabase แสดงใน Google OAuth client ตาม [คู่มือ Google Login](https://supabase.com/docs/guides/auth/social-login/auth-google)
6. ทดสอบด้วยบัญชีเจ้าของและสมาชิกแยกกัน ตรวจการบันทึกบิล การระงับบัญชีและสิทธิ์ดูประวัติก่อนเปิดใช้งานจริง

บิลร่างยังอยู่ในเบราว์เซอร์แยกตาม UUID บิลจากระบบเก่าให้นำเข้าผ่านหน้าประวัติบิลของ Admin บนเครื่องและโดเมนเดิม ข้อมูลทดสอบใน .data ไม่ย้ายขึ้นคลาวด์อัตโนมัติ ประวัติการเข้าชมแสดงย้อนหลัง 7 วันและล้างรายการหมดอายุเมื่อมีการบันทึกครั้งถัดไป

Guest ใช้คุกกี้ HttpOnly ที่ลงลายเซ็นและมีอายุ 7 วัน ตั้ง PORTFOLIO_GUEST_SECRET เป็นค่าสุ่มอย่างน้อย 32 ตัวอักษรที่ฝั่งเซิร์ฟเวอร์ ใช้ค่าเดียวกันทุก instance ชื่อ Guest ซ้ำกันได้แต่ UUID แยกกัน หากออกจากระบบหรือคุกกี้หมดอายุจะไม่สามารถกลับเข้าบัญชี Guest เดิมได้

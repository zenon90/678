const MESSAGES = {
  invalid_email: ['البريد الإلكتروني غير صحيح', 'Invalid email address'],
  email_taken: ['هذا البريد مسجّل بالفعل', 'This email is already registered'],
  username_taken: ['اسم المستخدم محجوز، جرّب غيره', 'This username is taken'],
  invalid_username: ['اسم المستخدم يجب أن يكون أحرف إنجليزية أو شرطات سفلية (حتى 15 حرفاً)', 'Username must use English letters or underscores (max 15)'],
  invalid_name: ['الاسم غير صحيح', 'Invalid name'],
  weak_password: ['كلمة المرور يجب أن تكون 8 أحرف على الأقل', 'Password must be at least 8 characters'],
  invalid_credentials: ['اسم المستخدم أو كلمة المرور غير صحيحة', 'Wrong username or password'],
  account_banned: ['تم حظر هذا الحساب', 'This account is banned'],
  account_not_found: ['لا يوجد حساب بهذا البريد', 'No account with this email'],
  wait_before_resend: ['انتظر قليلاً قبل طلب رمز جديد', 'Please wait before requesting a new code'],
  invalid_code: ['رمز التحقق غير صحيح', 'Invalid verification code'],
  code_expired: ['انتهت صلاحية الرمز، اطلب رمزاً جديداً', 'Code expired, request a new one'],
  invalid_token: ['تعذّر التحقق من حساب جوجل أو آبل', 'Could not verify the Google or Apple account'],
  missing_token: ['لم يتم استلام بيانات الحساب', 'Account data was not received'],
  setup_expired: ['انتهت جلسة الإعداد، ابدأ من جديد', 'Setup session expired, start again'],
  already_developer: ['لديك شارة مبرمج بالفعل', 'You already have a developer badge'],
  developer_only: ['هذه الصفحة لحسابات المبرمجين المعتمدين فقط', 'This page is for approved developer accounts only'],
  auth_required: ['يجب تسجيل الدخول أولاً', 'Please sign in first'],
  file_too_large: ['الملف كبير جداً (الحد 80 ميجابايت)', 'File is too large (80 MB limit)'],
  unsupported_file: ['نوع الملف غير مدعوم', 'Unsupported file type'],
  upload_failed: ['فشل رفع الملف', 'File upload failed'],
  empty_post: ['اكتب نصاً أو أرفق شيئاً قبل النشر', 'Write something or attach media first'],
  empty_comment: ['اكتب تعليقاً أولاً', 'Write a comment first'],
  missing_fields: ['أكمل جميع الحقول المطلوبة', 'Please complete the required fields'],
  missing_title: ['أدخل اسم المشروع', 'Enter a project name'],
  empty_message: ['اكتب نص الرسالة', 'Write the message text'],
  not_allowed: ['لا تملك صلاحية لهذا الإجراء', 'You are not allowed to do this'],
  cannot_modify_developer: ['لا يمكن تعديل حساب المطور', 'The developer account cannot be modified'],
  not_found: ['العنصر غير موجود', 'Not found'],
  post_not_found: ['المنشور غير موجود', 'Post not found'],
  invalid_app_key: ['مفتاح التطبيق غير صحيح', 'Invalid app key'],
  assistant_not_configured: ['لم يتم إعداد مفتاح Gemini بعد', 'Gemini key is not configured yet'],
  missing_emoji: ['اختر تفاعلاً أولاً', 'Pick a reaction first']
};

export function errorText(code, lang = 'ar') {
  const entry = MESSAGES[code];
  if (entry) return lang === 'en' ? entry[1] : entry[0];
  return lang === 'en' ? 'Something went wrong, please try again.' : 'حدث خطأ، جرّب مرة أخرى.';
}

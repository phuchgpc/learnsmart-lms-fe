/** Django's default password validators, approximated (messages as the backend sends them). */
const COMMON = new Set([
  'password',
  'password1',
  'passw0rd',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'abc12345',
  'matkhau123',
  '11111111',
  'iloveyou',
]);

export function validatePassword(password: string, email: string): string[] {
  const errors: string[] = [];
  if (password.length < 8) errors.push('Mật khẩu quá ngắn. Mật khẩu phải có ít nhất 8 ký tự.');
  if (COMMON.has(password.toLowerCase())) errors.push('Mật khẩu này quá phổ biến.');
  if (/^\d+$/.test(password)) errors.push('Mật khẩu không được chỉ gồm chữ số.');
  const localPart = email.split('@')[0]?.toLowerCase() ?? '';
  if (localPart.length >= 3 && password.toLowerCase().includes(localPart)) {
    errors.push('Mật khẩu quá giống với địa chỉ email.');
  }
  return errors;
}

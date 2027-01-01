import qrcode from 'qrcode';
import { generateTotpSecret, buildOtpauthUri } from './totp.js';

const secret = generateTotpSecret();
const uri = buildOtpauthUri({
  account: process.env.ADMIN_USER || 'admin',
  issuer: 'Dainik Praja Jagruti',
  secret,
});

console.log('\nADMIN_TOTP_SECRET=' + secret);
console.log('OTPAuth URI:', uri, '\n');

qrcode.toString(uri, { type: 'terminal', small: true }, (err, qr) => {
  if (err) {
    console.error('QR render failed:', err);
    return;
  }
  console.log(qr);
});
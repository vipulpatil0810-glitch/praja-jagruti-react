import 'dotenv/config';
import qrcode from 'qrcode-terminal';

const secret = process.env.ADMIN_TOTP_SECRET || process.env.TOTP_SECRET;
if (!secret) {
  console.error('ADMIN_TOTP_SECRET (or TOTP_SECRET) missing in .env / env');
  process.exit(1);
}

const issuer = encodeURIComponent('Dainik Praja Jagruti');
const account = encodeURIComponent('admin@praja-jagruti');
const cleanSecret = secret.replace(/\s+/g, '').toUpperCase();
const otpauthUrl = `otpauth://totp/${issuer}:${account}?secret=${cleanSecret}&issuer=${issuer}&digits=6&period=30`;

console.log('\notpauth URI (backup):', otpauthUrl, '\n');
qrcode.generate(otpauthUrl, { small: true });
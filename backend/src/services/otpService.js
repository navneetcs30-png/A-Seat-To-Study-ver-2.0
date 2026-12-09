import db from '../config/db.js';

/**
 * OTP Service for Student Mobile Verification
 * Generates secure 6-digit OTP, tracks expiry (10 min), and handles verification.
 */

export function generateOTP(length = 6) {
  // Generate random 6-digit code
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * 10)];
  }
  return otp;
}

export function createOTPRecord(phoneNumber, registrationNumber = null) {
  const otpCode = generateOTP(6);
  // 10 minutes expiration
  const expiryTime = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  // Invalidate any existing pending OTPs for this phone number
  db.prepare(`
    UPDATE otp_verifications 
    SET verification_status = 'EXPIRED' 
    WHERE phone_number = ? AND verification_status = 'PENDING'
  `).run(phoneNumber);

  // Insert new OTP record with all 4 parameters
  const result = db.prepare(`
    INSERT INTO otp_verifications (phone_number, registration_number, otp_code, expiry_time, verification_status)
    VALUES (?, ?, ?, ?, 'PENDING')
  `).run(phoneNumber, registrationNumber, otpCode, expiryTime);

  // Simulate sending SMS (logs clearly and can be consumed in dev mode)
  console.log(`\n==================================================`);
  console.log(`[SMS GATEWAY SIMULATION]`);
  console.log(`Recipient: ${phoneNumber} (Reg: ${registrationNumber || 'N/A'})`);
  console.log(`OTP Code:  ${otpCode}`);
  console.log(`Valid for: 10 minutes (Expires: ${expiryTime})`);
  console.log(`==================================================\n`);

  return {
    verificationId: result.lastInsertRowid,
    otpCode, // Returned for dev testing & instant UI auto-fill convenience
    expiryTime
  };
}

export function verifyOTPCode(phoneNumber, enteredOTP) {
  const now = new Date().toISOString();
  
  const record = db.prepare(`
    SELECT * FROM otp_verifications
    WHERE phone_number = ? AND verification_status = 'PENDING'
    ORDER BY created_at DESC LIMIT 1
  `).get(phoneNumber);

  if (!record) {
    return {
      success: false,
      message: 'No pending OTP found. Please request a new OTP.'
    };
  }

  if (new Date(record.expiry_time) < new Date(now)) {
    db.prepare(`UPDATE otp_verifications SET verification_status = 'EXPIRED' WHERE verification_id = ?`).run(record.verification_id);
    return {
      success: false,
      message: 'OTP has expired. Please request a new code.'
    };
  }

  const isMatch = record.otp_code === enteredOTP;

  if (!isMatch) {
    db.prepare(`UPDATE otp_verifications SET attempts = attempts + 1 WHERE verification_id = ?`).run(record.verification_id);
    return {
      success: false,
      message: 'Incorrect OTP code. Please enter the correct 6-digit code.'
    };
  }

  // Mark as verified
  db.prepare(`UPDATE otp_verifications SET verification_status = 'VERIFIED' WHERE verification_id = ?`).run(record.verification_id);

  return {
    success: true,
    registrationNumber: record.registration_number
  };
}

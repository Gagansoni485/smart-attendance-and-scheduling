import QRCode from 'qrcode';
import cloudinary from '../config/cloudinary.js';

const generateQRImage = async (token) => {
  try {
    // Generate QR code data URL
    const qrDataUrl = await QRCode.toDataURL(token, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    // Convert data URL to buffer
    const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    // Upload to Cloudinary
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'attendance_qr_codes',
          format: 'png',
          transformation: [
            { width: 300, height: 300, crop: 'limit' }
          ]
        },
        (error, result) => {
          if (error) {
            reject(new Error('QR code upload failed'));
          } else {
            resolve(result.secure_url);
          }
        }
      );
      
      stream.end(buffer);
    });
  } catch (error) {
    throw new Error('QR code generation failed: ' + error.message);
  }
};

export default {
  generateQRImage
};
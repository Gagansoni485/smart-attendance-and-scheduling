import QRCode from 'qrcode';

const generateQRImage = async (shortCode) => {
  try {
    console.log('🎯 Generating QR for 5-digit code:', shortCode);
    
    // Generate QR code data URL with the 5-digit code
    const qrDataUrl = await QRCode.toDataURL(shortCode, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    console.log('✅ QR image generated successfully');
    
    // Return only dataUrl - no Cloudinary dependency
    return {
      cloudinaryUrl: null,
      dataUrl: qrDataUrl
    };
  } catch (error) {
    console.error('❌ QR code generation failed:', error);
    throw new Error('QR code generation failed: ' + error.message);
  }
};

const generateShortCode = () => {
  const code = Math.floor(10000 + Math.random() * 90000).toString();
  console.log('🔢 Generated 5-digit code:', code);
  return code;
};

export {
  generateQRImage,
  generateShortCode
};
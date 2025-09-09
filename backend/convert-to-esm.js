import fs from 'fs';
import path from 'path';

// Files to convert (excluding node_modules and already converted files)
const filesToConvert = [
  'middleware/errorHandler.js',
  'middleware/auth.js',
  'middleware/geofence.js',
  'middleware/validation.js',
  'models/User.js',
  'models/QRCode.js',
  'models/Schedule.js',
  'models/Subject.js',
  'models/Attendance.js',
  'models/AuditLog.js',
  'models/Notification.js',
  'controllers/authController.js',
  'controllers/qrController.js',
  'controllers/attendanceController.js',
  'controllers/scheduleController.js',
  'controllers/subjectController.js',
  'controllers/notificationController.js',
  'controllers/auditController.js',
  'routes/auth.js',
  'routes/qr.js',
  'routes/attendance.js',
  'routes/schedules.js',
  'routes/subjects.js',
  'routes/notifications.js',
  'routes/audit.js',
  'utils/generateQR.js',
  'utils/auditLogger.js',
  'utils/geolocation.js',
  'utils/helpers.js',
  'utils/notifications.js',
  'config/cloudinary.js',
  'config/constants.js',
  'config/socket.js'
];

function convertFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Convert require statements to import statements
    content = content.replace(/const\s+(\w+)\s+=\s+require\(['"]([^'"]+)['"]\);?/g, 'import $1 from \'$2\';');
    content = content.replace(/const\s+\{([^}]+)\}\s+=\s+require\(['"]([^'"]+)['"]\);?/g, 'import { $1 } from \'$2\';');
    
    // Convert module.exports to export default
    content = content.replace(/module\.exports\s+=\s+([^;]+);?/g, 'export default $1;');
    content = content.replace(/module\.exports\s+=\s+\{([^}]+)\};?/g, 'export { $1 };');
    content = content.replace(/exports\.(\w+)\s+=\s+([^;]+);?/g, 'export const $1 = $2;');
    
    // Add .js extensions to local imports
    content = content.replace(/from\s+['"](\.[^'"]*?)['"];?/g, (match, path) => {
      if (!path.endsWith('.js')) {
        return match.replace(path, path + '.js');
      }
      return match;
    });
    
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✅ Converted: ${filePath}`);
  } catch (error) {
    console.error(`❌ Error converting ${filePath}:`, error.message);
  }
}

// Convert all files
filesToConvert.forEach(file => {
  const fullPath = path.join(process.cwd(), file);
  if (fs.existsSync(fullPath)) {
    convertFile(fullPath);
  } else {
    console.log(`⚠️  File not found: ${fullPath}`);
  }
});

console.log('\n🎉 Conversion complete!');

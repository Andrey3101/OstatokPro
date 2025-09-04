#!/usr/bin/env node

/**
 * Скрипт для конвертации SVG иконок в PNG
 * Требует установки: npm install -g svgexport
 * 
 * Запуск: node convert-icons.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const sizes = [
  { name: 'favicon', size: 32 },
  { name: 'icon-16x16', size: 16 },
  { name: 'icon-32x32', size: 32 },
  { name: 'icon-192x192', size: 192 },
  { name: 'icon-512x512', size: 512 },
  { name: 'apple-touch-icon', size: 180 }
];

console.log('🔄 Конвертация SVG иконок в PNG...');

sizes.forEach(({ name, size }) => {
  const svgPath = path.join(__dirname, `${name}.svg`);
  const pngPath = path.join(__dirname, `${name}.png`);
  
  if (fs.existsSync(svgPath)) {
    try {
      execSync(`svgexport "${svgPath}" "${pngPath}" ${size}:${size}`, { stdio: 'inherit' });
      console.log(`✅ ${name}.png создан (${size}x${size})`);
    } catch (error) {
      console.log(`⚠️  Ошибка конвертации ${name}: ${error.message}`);
      console.log('💡 Установите svgexport: npm install -g svgexport');
    }
  } else {
    console.log(`⚠️  Файл ${name}.svg не найден`);
  }
});

console.log('🎉 Конвертация завершена!');
console.log('📝 Теперь у вас есть как SVG, так и PNG версии иконок'); 
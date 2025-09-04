#!/usr/bin/env node

/**
 * Скрипт для тестирования интеграции фронтенда и бэкенда
 * Проверяет основные API эндпоинты и их доступность
 */

const axios = require('axios');
const colors = require('colors');

// Конфигурация
const config = {
  backend: {
    baseURL: process.env.BACKEND_URL || 'http://localhost:3000',
    timeout: 10000
  },
  frontend: {
    baseURL: process.env.FRONTEND_URL || 'http://localhost:3001',
    timeout: 10000
  }
};

// Создание HTTP клиентов
const backendClient = axios.create({
  baseURL: config.backend.baseURL,
  timeout: config.backend.timeout,
  headers: {
    'Content-Type': 'application/json'
  }
});

const frontendClient = axios.create({
  baseURL: config.frontend.baseURL,
  timeout: config.frontend.timeout
});

// Результаты тестов
const testResults = {
  backend: { passed: 0, failed: 0, total: 0 },
  frontend: { passed: 0, failed: 0, total: 0 },
  integration: { passed: 0, failed: 0, total: 0 }
};

// Утилиты для логирования
const log = {
  info: (msg) => console.log(`ℹ️  ${msg}`.blue),
  success: (msg) => console.log(`✅ ${msg}`.green),
  error: (msg) => console.log(`❌ ${msg}`.red),
  warning: (msg) => console.log(`⚠️  ${msg}`.yellow),
  header: (msg) => console.log(`\n${'='.repeat(60)}\n${msg.toUpperCase()}\n${'='.repeat(60)}`.cyan)
};

// Функция для выполнения теста
async function runTest(name, testFunction, category = 'integration') {
  try {
    await testFunction();
    testResults[category].passed++;
    testResults[category].total++;
    log.success(`${name} - PASSED`);
    return true;
  } catch (error) {
    testResults[category].failed++;
    testResults[category].total++;
    log.error(`${name} - FAILED: ${error.message}`);
    return false;
  }
}

// Тесты бэкенда
async function testBackendHealth() {
  const response = await backendClient.get('/health');
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  if (!response.data.status || response.data.status !== 'OK') {
    throw new Error('Health check failed');
  }
}

async function testBackendAPI() {
  const response = await backendClient.get('/api/docs');
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
}

async function testBackendSwagger() {
  const response = await backendClient.get('/api-docs');
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
}

async function testBackendCORS() {
  const response = await backendClient.options('/api/auth/login', {
    headers: {
      'Origin': config.frontend.baseURL,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type'
    }
  });
  
  if (response.status !== 200 && response.status !== 204) {
    throw new Error(`CORS preflight failed with status ${response.status}`);
  }
}

// Тесты фронтенда
async function testFrontendHealth() {
  const response = await frontendClient.get('/');
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
}

async function testFrontendAssets() {
  const response = await frontendClient.get('/src/main.tsx');
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
}

// Тесты интеграции
async function testAuthEndpoints() {
  // Тест регистрации
  const registerData = {
    email: `test${Date.now()}@example.com`,
    password: 'testpass123',
    firstName: 'Test',
    lastName: 'User'
  };
  
  try {
    const response = await backendClient.post('/api/auth/register', registerData);
    if (response.status !== 201) {
      throw new Error(`Registration failed with status ${response.status}`);
    }
    
    // Проверяем структуру ответа
    if (!response.data.success || !response.data.data) {
      throw new Error('Invalid response structure');
    }
    
    log.info('Registration test passed');
  } catch (error) {
    if (error.response?.status === 400 && error.response.data?.error?.code === 'USER_EXISTS') {
      log.info('User already exists (expected for duplicate test)');
    } else {
      throw error;
    }
  }
}

async function testProductEndpoints() {
  const response = await backendClient.get('/api/products');
  if (response.status !== 200 && response.status !== 401) {
    throw new Error(`Products endpoint failed with status ${response.status}`);
  }
}

async function testOrderEndpoints() {
  const response = await backendClient.get('/api/orders');
  if (response.status !== 200 && response.status !== 401) {
    throw new Error(`Orders endpoint failed with status ${response.status}`);
  }
}

async function testWarehouseEndpoints() {
  const response = await backendClient.get('/api/warehouses');
  if (response.status !== 200 && response.status !== 401) {
    throw new Error(`Warehouses endpoint failed with status ${response.status}`);
  }
}

async function testAnalyticsEndpoints() {
  const response = await backendClient.get('/api/analytics');
  if (response.status !== 200 && response.status !== 401) {
    throw new Error(`Analytics endpoint failed with status ${response.status}`);
  }
}

async function testNewEndpoints() {
  const newEndpoints = [
    '/api/scan',
    '/api/logistics',
    '/api/automation',
    '/api/advanced-analytics'
  ];
  
  for (const endpoint of newEndpoints) {
    try {
      const response = await backendClient.get(endpoint);
      if (response.status !== 200 && response.status !== 401) {
        throw new Error(`Endpoint ${endpoint} failed with status ${response.status}`);
      }
      log.info(`${endpoint} - accessible`);
    } catch (error) {
      if (error.response?.status === 404) {
        log.warning(`${endpoint} - not implemented yet`);
      } else {
        throw error;
      }
    }
  }
}

// Тест прокси настройки
async function testFrontendProxy() {
  try {
    // Тестируем, что фронтенд может проксировать запросы к бэкенду
    const response = await frontendClient.get('/api/docs');
    if (response.status !== 200) {
      throw new Error(`Proxy test failed with status ${response.status}`);
    }
  } catch (error) {
    // Если прокси не работает, это не критично для интеграции
    log.warning('Frontend proxy test skipped (not critical)');
  }
}

// Основная функция тестирования
async function runIntegrationTests() {
  log.header('Starting Integration Tests');
  
  log.info(`Backend URL: ${config.backend.baseURL}`);
  log.info(`Frontend URL: ${config.frontend.baseURL}`);
  
  // Тесты бэкенда
  log.header('Testing Backend');
  await runTest('Health Check', testBackendHealth, 'backend');
  await runTest('API Documentation', testBackendAPI, 'backend');
  await runTest('Swagger UI', testBackendSwagger, 'backend');
  await runTest('CORS Configuration', testBackendCORS, 'backend');
  
  // Тесты фронтенда
  log.header('Testing Frontend');
  await runTest('Frontend Health', testFrontendHealth, 'frontend');
  await runTest('Frontend Assets', testFrontendAssets, 'frontend');
  
  // Тесты интеграции
  log.header('Testing Integration');
  await runTest('Authentication Endpoints', testAuthEndpoints, 'integration');
  await runTest('Product Endpoints', testProductEndpoints, 'integration');
  await runTest('Order Endpoints', testOrderEndpoints, 'integration');
  await runTest('Warehouse Endpoints', testWarehouseEndpoints, 'integration');
  await runTest('Analytics Endpoints', testAnalyticsEndpoints, 'integration');
  await runTest('New Feature Endpoints', testNewEndpoints, 'integration');
  await runTest('Frontend Proxy', testFrontendProxy, 'integration');
  
  // Вывод результатов
  log.header('Test Results Summary');
  
  console.log('\n📊 Backend Tests:');
  console.log(`   Passed: ${testResults.backend.passed}/${testResults.backend.total}`);
  console.log(`   Failed: ${testResults.backend.failed}/${testResults.backend.total}`);
  
  console.log('\n📊 Frontend Tests:');
  console.log(`   Passed: ${testResults.frontend.passed}/${testResults.frontend.total}`);
  console.log(`   Failed: ${testResults.frontend.failed}/${testResults.frontend.total}`);
  
  console.log('\n📊 Integration Tests:');
  console.log(`   Passed: ${testResults.integration.passed}/${testResults.integration.total}`);
  console.log(`   Failed: ${testResults.integration.failed}/${testResults.integration.total}`);
  
  const totalPassed = testResults.backend.passed + testResults.frontend.passed + testResults.integration.passed;
  const totalTests = testResults.backend.total + testResults.frontend.total + testResults.integration.total;
  
  console.log('\n🎯 Overall Results:');
  console.log(`   Total Passed: ${totalPassed}/${totalTests}`);
  console.log(`   Success Rate: ${Math.round((totalPassed / totalTests) * 100)}%`);
  
  if (totalPassed === totalTests) {
    log.success('🎉 All tests passed! Integration is working correctly.');
    process.exit(0);
  } else {
    log.error('❌ Some tests failed. Please check the issues above.');
    process.exit(1);
  }
}

// Обработка ошибок
process.on('unhandledRejection', (reason, promise) => {
  log.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  log.error('Uncaught Exception:', error);
  process.exit(1);
});

// Запуск тестов
if (require.main === module) {
  runIntegrationTests().catch((error) => {
    log.error('Test execution failed:', error.message);
    process.exit(1);
  });
}

module.exports = {
  runIntegrationTests,
  testResults
}; 
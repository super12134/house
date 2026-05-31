const http = require('http');

const API_HOST = 'localhost';
const API_PORT = 3000;
const API_PATH = '/api/houses';

// 参数配置
const BUILDINGS = [
  { name: 'A', type: '电梯楼' },
  { name: 'B', type: '步梯楼' }
];
const FLOORS = 8;
const ROOMS_PER_FLOOR = 5;
const AREA = '清城区';

let successCount = 0;
let failCount = 0;

function pad(num) {
  return String(num).padStart(2, '0');
}

function addHouse(doorNumber, type) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      door_number: doorNumber,
      type: type,
      area: AREA
    });

    const options = {
      hostname: API_HOST,
      port: API_PORT,
      path: API_PATH,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        if (res.statusCode === 201) {
          successCount++;
          console.log(`✅ [${successCount}] 新增成功: ${doorNumber}`);
          resolve();
        } else {
          failCount++;
          console.log(`❌ [失败] ${doorNumber}: ${body}`);
          resolve();
        }
      });
    });

    req.on('error', (err) => {
      failCount++;
      console.log(`❌ [错误] ${doorNumber}: ${err.message}`);
      resolve();
    });

    req.write(data);
    req.end();
  });
}

async function main() {
  console.log('===== 开始批量新增房源 =====');
  console.log(`配置: ${BUILDINGS.length}栋, ${FLOORS}层/栋, ${ROOMS_PER_FLOOR}间/层`);
  console.log(`区域: ${AREA}`);
  console.log('');

  const tasks = [];

  for (const building of BUILDINGS) {
    for (let floor = 1; floor <= FLOORS; floor++) {
      for (let room = 1; room <= ROOMS_PER_FLOOR; room++) {
        const doorNumber = `${building.name}-${floor}-${pad(room)}`;
        tasks.push(addHouse(doorNumber, building.type));
      }
    }
  }

  // 并行发送请求（控制并发数，避免压垮服务）
  const CONCURRENCY = 5;
  for (let i = 0; i < tasks.length; i += CONCURRENCY) {
    const batch = tasks.slice(i, i + CONCURRENCY);
    await Promise.all(batch);
  }

  console.log('');
  console.log('===== 批量新增完成 =====');
  console.log(`总计: ${successCount + failCount}间`);
  console.log(`成功: ${successCount}间`);
  console.log(`失败: ${failCount}间`);
}

main().catch(console.error);
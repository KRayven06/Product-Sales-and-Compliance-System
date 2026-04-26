const fs = require('fs');

const users = [2, 3, 4];
const products = [
  { id: 1, region: 1, price: 299 },
  { id: 2, region: 2, price: 12.5 },
  { id: 3, region: 3, price: 45 },
  { id: 4, region: 2, price: 89 },
  { id: 5, region: 1, price: 150 },
  { id: 6, region: 3, price: 3.5 },
  { id: 7, region: 3, price: 49.99 },
  { id: 8, region: 2, price: 20 },
  { id: 9, region: 2, price: 9.99 },
  { id: 10, region: 1, price: 15 },
  { id: 11, region: 1, price: 5 },
  { id: 12, region: 2, price: 25 },
  { id: 13, region: 3, price: 5000 },
  { id: 14, region: 3, price: 18 },
  { id: 15, region: 3, price: 0 },
  { id: 16, region: 1, price: 199 },
  { id: 17, region: 1, price: 12 },
  { id: 18, region: 2, price: 8.5 }
];

let saleSql = '\n-- ========== 6. SALES AND SALE_PRODUCTS ==========\n';
saleSql += 'INSERT INTO Sale (sale_id, user_id, total_amount, sale_date, region_id) VALUES\n';

let saleRows = [];
let spRows = [];

// Base date: March 1, 2026
const baseTime = new Date('2026-03-01T10:00:00Z').getTime();

for (let i = 1; i <= 25; i++) {
  const p = products[Math.floor(Math.random() * products.length)];
  const user = users[Math.floor(Math.random() * users.length)];
  
  // ensure we have at least one of each case
  let prod = p;
  if (i === 1) prod = products.find(pr => [1,4,6,8,11,13,15,17,18].includes(pr.id)); // SUCCESS
  if (i === 2) prod = products.find(pr => [2,5,7,10,14,16].includes(pr.id)); // FAILED
  if (i === 3) prod = products.find(pr => pr.id === 9); // SUCCESS_WITH_WARNING
  if (i === 4) prod = products.find(pr => [3,12].includes(pr.id)); // UNDER_REVIEW
  
  const quantity = Math.floor(Math.random() * 5) + 1;
  const unitPrice = prod.price || 10.0;
  const totalAmount = quantity * unitPrice;
  
  // Random time within 45 days
  const saleDate = new Date(baseTime + Math.random() * 45 * 24 * 60 * 60 * 1000);
  const formattedDate = saleDate.toISOString().replace('T', ' ').substring(0, 19);

  saleRows.push(`(${i}, ${user}, ${totalAmount.toFixed(2)}, '${formattedDate}', ${prod.region})`);
  spRows.push(`(${i}, ${prod.id}, ${quantity}, ${unitPrice.toFixed(2)})`);
}

saleSql += saleRows.join(',\n') + ';\n\n';

saleSql += 'INSERT INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES\n';
saleSql += spRows.join(',\n') + ';\n';

let seed = fs.readFileSync('database/seed.sql', 'utf8');
seed += saleSql;
fs.writeFileSync('database/seed.sql', seed);

console.log('Appended 25 sales to seed.sql');

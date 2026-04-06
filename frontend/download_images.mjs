import fs from 'fs';
import https from 'https';
import path from 'path';

const images = [
  { name: 'stone.jpg', w: 500, h: 500, seed: 'stone' },
  { name: 'place-hero-1.jpg', w: 400, h: 600, seed: 'room1' },
  { name: 'place-hero-2.jpg', w: 400, h: 600, seed: 'room2' },
  { name: 'place-1.jpg', w: 800, h: 500, seed: 'place1' },
  { name: 'place-2.jpg', w: 800, h: 500, seed: 'place2' },
  { name: 'place-3.jpg', w: 800, h: 500, seed: 'place3' },
  { name: 'place-4.jpg', w: 800, h: 500, seed: 'place4' },
  { name: 'place-5.jpg', w: 800, h: 500, seed: 'place5' },
  { name: 'place-6.jpg', w: 800, h: 500, seed: 'place6' },
  { name: 'place-7.jpg', w: 800, h: 500, seed: 'place7' },
  { name: 'place-side-1.jpg', w: 400, h: 600, seed: 'side1' },
  { name: 'place-side-2.jpg', w: 400, h: 600, seed: 'side2' },
  { name: 'place-side-3.jpg', w: 400, h: 600, seed: 'side3' },
  { name: 'place-side-4.jpg', w: 400, h: 600, seed: 'side4' },
  { name: 'obj-inline-1.jpg', w: 200, h: 250, seed: 'obj1' },
  { name: 'obj-inline-2.jpg', w: 200, h: 250, seed: 'obj2' },
  { name: 'obj-1.jpg', w: 500, h: 700, seed: 'obj3' },
  { name: 'obj-2.jpg', w: 500, h: 700, seed: 'obj4' },
  { name: 'obj-3.jpg', w: 500, h: 700, seed: 'obj5' },
  { name: 'obj-4.jpg', w: 500, h: 700, seed: 'obj6' },
  { name: 'connection-bg.jpg', w: 1920, h: 1080, seed: 'bridge' },
  { name: 'update-1.jpg', w: 800, h: 500, seed: 'upd1' },
  { name: 'update-2.jpg', w: 800, h: 500, seed: 'upd2' },
  { name: 'update-3.jpg', w: 800, h: 500, seed: 'upd3' },
  { name: 'person-1.jpg', w: 600, h: 600, seed: 'person1' },
  { name: 'person-2.jpg', w: 600, h: 600, seed: 'person2' },
  { name: 'person-3.jpg', w: 600, h: 600, seed: 'person3' }
];

const dir = path.join(process.cwd(), 'public', 'images');
if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
}

async function download() {
  for (const img of images) {
    const url = `https://picsum.photos/seed/${img.seed}/${img.w}/${img.h}`;
    const dest = path.join(dir, img.name);
    
    console.log(`Downloading ${img.name}...`);
    await new Promise((resolve, reject) => {
      https.get(url, (response) => {
        // Handle redirects if any
        if (response.statusCode === 301 || response.statusCode === 302) {
          https.get(response.headers.location, (redirectResponse) => {
            const file = fs.createWriteStream(dest);
            redirectResponse.pipe(file);
            file.on('finish', () => { file.close(); resolve(); });
          });
        } else {
          const file = fs.createWriteStream(dest);
          response.pipe(file);
          file.on('finish', () => { file.close(); resolve(); });
        }
      }).on('error', reject);
    });
  }
  console.log('Done downloading placeholder images.');
}

download();

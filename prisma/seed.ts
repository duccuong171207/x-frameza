/* eslint-disable no-console */
import { PrismaClient, MediaType, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ---- Deterministic PRNG so reseeds are stable ----
let seed = 1337;
function rng() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}
function pickN<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < n && copy.length) {
    out.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]);
  }
  return out;
}
function int(min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}
function slug(base: string, i: number): string {
  return (
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) + '-' + i
  );
}

const CATEGORIES = [
  { name: 'Landscape', description: 'Mountains, valleys, and sweeping vistas.' },
  { name: 'Portrait', description: 'Faces, expressions, and the human story.' },
  { name: 'Street', description: 'Candid moments from the urban world.' },
  { name: 'Wildlife', description: 'Animals in their natural habitat.' },
  { name: 'Architecture', description: 'Structures, lines, and built form.' },
  { name: 'Macro', description: 'The small world up close.' },
  { name: 'Travel', description: 'Places near and far.' },
  { name: 'Abstract', description: 'Color, shape, and form.' },
  { name: 'Black & White', description: 'Monochrome storytelling.' },
  { name: 'Nature', description: 'Flora, fauna, and the wild.' },
];

const TAGS = [
  'sunset', 'mountains', 'ocean', 'forest', 'city', 'night', 'bokeh', 'minimal',
  'vintage', 'film', 'golden-hour', 'fog', 'reflection', 'silhouette', 'rain',
  'snow', 'desert', 'waterfall', 'skyline', 'aerial', 'long-exposure', 'pastel',
  'vibrant', 'moody', 'analog', 'wildlife', 'flowers', 'birds', 'architecture', 'travel',
];

const CAMERAS = [
  { make: 'Canon', model: 'EOS R5', lens: 'RF 24-70mm f/2.8' },
  { make: 'Sony', model: 'A7 IV', lens: 'FE 35mm f/1.4 GM' },
  { make: 'Nikon', model: 'Z9', lens: 'NIKKOR Z 70-200mm f/2.8' },
  { make: 'Fujifilm', model: 'X-T5', lens: 'XF 56mm f/1.2' },
  { make: 'Leica', model: 'Q3', lens: 'Summilux 28mm f/1.7' },
];

const APERTURES = ['f/1.4', 'f/1.8', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/11'];
const SHUTTERS = ['1/2000s', '1/1000s', '1/500s', '1/250s', '1/125s', '1/60s', '1/30s', '1s', '30s'];
const ISOS = ['100', '200', '400', '800', '1600', '3200'];
const FOCALS = ['16mm', '24mm', '35mm', '50mm', '85mm', '135mm', '200mm'];

const TITLE_ADJ = ['Golden', 'Misty', 'Silent', 'Wild', 'Crimson', 'Frozen', 'Endless', 'Hidden', 'Electric', 'Quiet', 'Distant', 'Sacred', 'Velvet', 'Restless', 'Fading'];
const TITLE_NOUN = ['Horizon', 'Summit', 'Tide', 'Valley', 'Avenue', 'Bloom', 'Shadow', 'Current', 'Reverie', 'Passage', 'Drift', 'Ember', 'Mirage', 'Solitude', 'Echo'];

const DESCRIPTIONS = [
  'Shot during the blue hour after a long hike. The light only lasted a few minutes.',
  'A quiet moment caught between the chaos of the city.',
  'Hand-held at the edge of the cliff. Worth every second of the climb.',
  'Part of an ongoing series exploring texture and negative space.',
  'The fog rolled in just as the sun broke the ridge line.',
  'No filters, no edits beyond a gentle curve adjustment.',
  'One of my favorite frames from the trip — the colors were unreal in person.',
  'Studied this scene for weeks before the conditions finally aligned.',
];

// Sample CC0 / public video sources (Google sample bucket).
const SAMPLE_VIDEOS = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4',
];

function photoUrl(id: number, w: number, h: number): string {
  // picsum.photos provides stable, seeded placeholder photography.
  return `https://picsum.photos/seed/frameza-${id}/${w}/${h}`;
}

const FIRST = ['Ava', 'Noah', 'Mia', 'Liam', 'Zoe', 'Kai', 'Luna', 'Ezra', 'Iris', 'Leo', 'Nora', 'Finn', 'Maya', 'Ravi', 'Sora', 'Theo', 'Elena', 'Owen', 'Priya', 'Hugo'];
const LAST = ['Bennett', 'Castro', 'Okafor', 'Lindqvist', 'Tanaka', 'Moreau', 'Silva', 'Khan', 'Nakamura', 'Rossi', 'Holm', 'Adeyemi', 'Petrov', 'Costa', 'Wu', 'Hassan', 'Berg', 'Diaz', 'Singh', 'Larsen'];
const BIOS = [
  'Landscape photographer chasing light across the northern coast.',
  'Documentary work and street portraiture. Always shooting analog.',
  'I photograph the quiet in-between moments most people walk past.',
  'Wildlife & conservation storytelling. Based wherever the migration is.',
  'Architecture, geometry, and the way cities breathe at dawn.',
  'Macro and abstract. Finding worlds in the spaces between.',
];

async function main() {
  console.log('🌱 Seeding X Frameza...');

  // Clean slate (order respects FK constraints).
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.collectionItem.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.like.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.mediaTag.deleteMany();
  await prisma.media.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.category.deleteMany();
  await prisma.siteSetting.deleteMany();
  await prisma.user.deleteMany();

  // ---- Site settings ----
  const settings: Record<string, string> = {
    siteName: 'X Frameza',
    tagline: 'Capture. Share. Inspire.',
    registrationEnabled: 'false',
    heroHeading: 'Capture. Share. Inspire.',
    heroSubheading: 'A curated home for photography and film. Discover work from a community of invited creators.',
    allowComments: 'true',
    allowUploads: 'true',
    maxUploadMb: '50',
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.create({ data: { key, value } });
  }

  // ---- Categories ----
  const categories = [];
  for (const c of CATEGORIES) {
    categories.push(
      await prisma.category.create({
        data: {
          name: c.name,
          slug: c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/&/g, 'and'),
          description: c.description,
        },
      }),
    );
  }
  console.log(`  ✓ ${categories.length} categories`);

  // ---- Tags ----
  const tags = [];
  for (const t of TAGS) {
    tags.push(
      await prisma.tag.create({ data: { name: t, slug: t } }),
    );
  }
  console.log(`  ✓ ${tags.length} tags`);

  // ---- Users ----
  const adminPass = await bcrypt.hash('Admin@123', 10);
  const userPass = await bcrypt.hash('User@123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@xframeza.com',
      username: 'admin',
      displayName: 'X Frameza Admin',
      passwordHash: adminPass,
      role: Role.ADMIN,
      bio: 'Curator and administrator of X Frameza.',
      avatarUrl: photoUrl(900, 200, 200),
      coverUrl: photoUrl(901, 1600, 400),
      location: 'Reykjavík, Iceland',
    },
  });

  const users = [admin];
  for (let i = 0; i < 20; i++) {
    const first = FIRST[i % FIRST.length];
    const last = LAST[i % LAST.length];
    const username = `${first}${last}`.toLowerCase();
    users.push(
      await prisma.user.create({
        data: {
          email: `${username}@xframeza.com`,
          username,
          displayName: `${first} ${last}`,
          passwordHash: userPass,
          role: Role.USER,
          bio: pick(BIOS),
          avatarUrl: photoUrl(800 + i, 200, 200),
          coverUrl: photoUrl(700 + i, 1600, 400),
          location: pick(['Tokyo, JP', 'Oslo, NO', 'Lisbon, PT', 'Nairobi, KE', 'Vancouver, CA', 'Lima, PE', 'Seoul, KR', 'Berlin, DE']),
          website: rng() > 0.5 ? `https://${username}.photo` : null,
        },
      }),
    );
  }
  // The first non-admin user is a stable demo login.
  console.log(`  ✓ ${users.length} users (incl. admin)`);

  const creators = users.filter((u) => u.role === Role.USER);

  // ---- Media: 200 photos + 50 videos ----
  const media = [];
  let counter = 0;

  for (let i = 0; i < 200; i++) {
    const title = `${pick(TITLE_ADJ)} ${pick(TITLE_NOUN)}`;
    const author = pick(creators);
    const cam = pick(CAMERAS);
    const w = pick([1200, 1350, 1600, 1080]);
    const h = pick([800, 900, 1080, 1600]);
    const m = await prisma.media.create({
      data: {
        type: MediaType.PHOTO,
        title,
        description: pick(DESCRIPTIONS),
        slug: slug(title, counter++),
        fileUrl: photoUrl(i + 1, w, h),
        thumbnailUrl: photoUrl(i + 1, 600, Math.round((h / w) * 600)),
        width: w,
        height: h,
        sizeBytes: int(800_000, 8_000_000),
        mimeType: 'image/jpeg',
        featured: rng() > 0.88,
        viewCount: int(20, 12000),
        authorId: author.id,
        categoryId: pick(categories).id,
        cameraMake: cam.make,
        cameraModel: cam.model,
        lens: cam.lens,
        focalLength: pick(FOCALS),
        aperture: pick(APERTURES),
        shutterSpeed: pick(SHUTTERS),
        iso: pick(ISOS),
        takenAt: new Date(Date.now() - int(0, 365) * 86400_000),
        tags: {
          create: pickN(tags, int(2, 5)).map((t) => ({ tagId: t.id })),
        },
      },
    });
    media.push(m);
  }
  console.log('  ✓ 200 photos');

  for (let i = 0; i < 50; i++) {
    const title = `${pick(TITLE_ADJ)} ${pick(TITLE_NOUN)} (Film)`;
    const author = pick(creators);
    const vurl = SAMPLE_VIDEOS[i % SAMPLE_VIDEOS.length];
    const m = await prisma.media.create({
      data: {
        type: MediaType.VIDEO,
        title,
        description: pick(DESCRIPTIONS),
        slug: slug(title, counter++),
        fileUrl: vurl,
        thumbnailUrl: photoUrl(500 + i, 600, 340),
        posterUrl: photoUrl(500 + i, 1280, 720),
        width: 1280,
        height: 720,
        durationSec: int(30, 600),
        sizeBytes: int(5_000_000, 80_000_000),
        mimeType: 'video/mp4',
        featured: rng() > 0.85,
        viewCount: int(50, 20000),
        authorId: author.id,
        categoryId: pick(categories).id,
        takenAt: new Date(Date.now() - int(0, 365) * 86400_000),
        tags: {
          create: pickN(tags, int(2, 4)).map((t) => ({ tagId: t.id })),
        },
      },
    });
    media.push(m);
  }
  console.log('  ✓ 50 videos');

  // ---- Follows ----
  let followCount = 0;
  for (const u of creators) {
    const targets = pickN(
      creators.filter((c) => c.id !== u.id),
      int(2, 8),
    );
    for (const t of targets) {
      try {
        await prisma.follow.create({
          data: { followerId: u.id, followingId: t.id },
        });
        followCount++;
      } catch {
        /* unique constraint — skip dupes */
      }
    }
  }
  console.log(`  ✓ ${followCount} follows`);

  // ---- Likes & favorites ----
  let likeCount = 0;
  let favCount = 0;
  for (const m of media) {
    const likers = pickN(creators, int(0, Math.min(15, creators.length)));
    for (const u of likers) {
      try {
        await prisma.like.create({ data: { userId: u.id, mediaId: m.id } });
        likeCount++;
      } catch {}
    }
    const favers = pickN(creators, int(0, 6));
    for (const u of favers) {
      try {
        await prisma.favorite.create({ data: { userId: u.id, mediaId: m.id } });
        favCount++;
      } catch {}
    }
  }
  console.log(`  ✓ ${likeCount} likes, ${favCount} favorites`);

  // ---- Comments (500, some nested) ----
  const COMMENT_BODIES = [
    'This is stunning. The light is doing all the work and yet it feels effortless.',
    'Incredible composition. How long did you wait for this?',
    'The color grade here is perfect. What did you shoot it on?',
    'Saved to my collection immediately. Beautiful.',
    'That texture in the foreground is unreal.',
    'One of the best frames I have seen all week.',
    'The mood is everything. Really evocative work.',
    'Love the negative space. Less is so much more here.',
    'Absolutely gorgeous. The tones are buttery.',
    'This belongs in a gallery. Stunning.',
    'Great eye. The framing pulls you right in.',
    'Wow, the depth here is incredible.',
  ];
  const REPLY_BODIES = [
    'Thank you so much! Means a lot.',
    'Appreciate it — waited about 40 minutes for the cloud to clear.',
    'Shot on the camera in the metadata, lightly graded in post.',
    'Thanks! It was a magical evening.',
    'So kind of you, thank you 🙏',
  ];

  let commentCount = 0;
  const topLevel = [];
  while (commentCount < 380) {
    const m = pick(media);
    const author = pick(creators);
    const c = await prisma.comment.create({
      data: { body: pick(COMMENT_BODIES), mediaId: m.id, authorId: author.id },
    });
    topLevel.push({ comment: c, mediaId: m.id });
    commentCount++;
  }
  // Nested replies up to 500 total.
  while (commentCount < 500) {
    const parent = pick(topLevel);
    const author = pick(creators);
    await prisma.comment.create({
      data: {
        body: pick(REPLY_BODIES),
        mediaId: parent.mediaId,
        authorId: author.id,
        parentId: parent.comment.id,
      },
    });
    commentCount++;
  }
  console.log(`  ✓ ${commentCount} comments (incl. replies)`);

  // ---- Collections ----
  const COLLECTION_NAMES = ['Best of 2025', 'Moody Skies', 'Street Stories', 'Wanderlust', 'Monochrome', 'Golden Hours'];
  let collCount = 0;
  for (const u of pickN(creators, 12)) {
    const name = pick(COLLECTION_NAMES);
    const coll = await prisma.collection.create({
      data: {
        name,
        slug: slug(name + '-' + u.username, collCount++),
        description: 'A hand-picked selection of favorites.',
        ownerId: u.id,
        coverUrl: pick(media).thumbnailUrl,
      },
    });
    const items = pickN(media, int(4, 12));
    let pos = 0;
    for (const it of items) {
      try {
        await prisma.collectionItem.create({
          data: { collectionId: coll.id, mediaId: it.id, position: pos++ },
        });
      } catch {}
    }
  }
  console.log(`  ✓ ${collCount} collections`);

  // ---- A few notifications for the demo user ----
  const demoUser = creators[0];
  for (let i = 0; i < 6; i++) {
    const actor = pick(creators.filter((c) => c.id !== demoUser.id));
    await prisma.notification.create({
      data: {
        userId: demoUser.id,
        actorId: actor.id,
        type: pick(['LIKE', 'COMMENT', 'FOLLOW', 'FAVORITE']) as any,
        message: pick([
          `${actor.displayName} liked your photo`,
          `${actor.displayName} commented on your work`,
          `${actor.displayName} started following you`,
          `${actor.displayName} favorited your video`,
        ]),
        read: i > 2,
      },
    });
  }

  console.log('\n✅ Seed complete.');
  console.log('   Admin:  admin@xframeza.com / Admin@123');
  console.log(`   User:   ${demoUser.email} / User@123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

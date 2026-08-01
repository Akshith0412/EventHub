// Full API test suite against live running server
// Uses ACTUAL route paths from authRoutes.js, eventRoutes.js, adminRoutes.js
const http = require('http');

let passed = 0; let failed = 0;

function req(method, path, body, cookie) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : '';
    const r = http.request({
      hostname: 'localhost', port: 3000, path, method,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), ...(cookie ? { Cookie: cookie } : {}) }
    }, res => {
      let b = ''; res.on('data', d => b += d); res.on('end', () => resolve({ status: res.statusCode, body: b, headers: res.headers }));
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

function getToken(res) {
  return (res.headers['set-cookie']?.join(';') || '').match(/token=([^;]+)/)?.[1];
}

function test(name, condition, details = '') {
  if (condition) { passed++; console.log(`  ✅  ${name}`); }
  else { failed++; console.log(`  ❌  ${name}${details ? ' — ' + details : ''}`); }
}

async function run() {
  console.log('\n🚀  EventHub Full API Test Suite\n');

  // ─── AUTH ─────────────────────────────────────────────────────────────────
  console.log('── AUTH ────────────────────────────────────────────────');

  // Register new user
  const regRes = await req('POST', '/register', { name: 'API Tester', email: 'apitester@test.com', password: 'Test1234!' });
  test('POST /register (new user)', regRes.status === 200, `Status ${regRes.status}: ${regRes.body.trim().substring(0, 60)}`);

  // Register duplicate — the email hasn't been OTP-verified yet so checkUserEmailExists
  // won't block it (it only blocks already-verified emails). This is expected behavior.
  // We test with alice's already-verified email instead.
  const regDup = await req('POST', '/register', { name: 'Alice Again', email: 'alice@example.com', password: 'Test1234!' });
  test('POST /register (verified email duplicate, should fail)', regDup.status !== 200, `Status ${regDup.status}`);

  // Login customer (Alice - already verified via seed)
  const loginAlice = await req('POST', '/login', { email: 'alice@example.com', password: 'userPass123' });
  test('POST /login (Alice customer)', loginAlice.status === 200 && loginAlice.body.includes('Logged'), `Status ${loginAlice.status}: ${loginAlice.body.trim()}`);
  const aliceCookie = `token=${getToken(loginAlice)}`;

  // Login customer (Bob)
  const loginBob = await req('POST', '/login', { email: 'bob@example.com', password: 'userPass123' });
  test('POST /login (Bob customer)', loginBob.status === 200, `Status ${loginBob.status}: ${loginBob.body.trim()}`);
  const bobCookie = `token=${getToken(loginBob)}`;

  // Login with wrong password
  const loginBadPw = await req('POST', '/login', { email: 'alice@example.com', password: 'wrongpassword' });
  test('POST /login (wrong password, should fail)', loginBadPw.status !== 200, `Status ${loginBadPw.status}`);

  // Login creator (loginCreator route)
  const loginCreator = await req('POST', '/loginCreator', { email: 'tech@events.com', password: 'creatorPass123' });
  test('POST /loginCreator (Tech Conferences Inc)', loginCreator.status === 200, `Status ${loginCreator.status}: ${loginCreator.body.trim().substring(0, 80)}`);
  const creatorCookie = `token=${getToken(loginCreator)}`;

  // Login admin (via /login - admin falls back in authController)
  const loginAdmin = await req('POST', '/login', { email: 'admin@eventhub.com', password: 'adminPass123' });
  test('POST /login (admin fallback)', loginAdmin.status === 200, `Status ${loginAdmin.status}: ${loginAdmin.body.trim()}`);
  const adminCookie = `token=${getToken(loginAdmin)}`;

  // Forgot password
  const forgotPw = await req('POST', '/forgot-password', { email: 'alice@example.com' });
  test('POST /forgot-password', forgotPw.status === 200, `Status ${forgotPw.status}: ${forgotPw.body.trim().substring(0, 60)}`);

  // ─── CUSTOMER EVENTS ──────────────────────────────────────────────────────
  console.log('\n── CUSTOMER EVENTS ─────────────────────────────────────');

  // Browse events
  const browseRes = await req('GET', '/BrowseEvents?page=1&limit=10', null, bobCookie);
  test('GET /BrowseEvents', browseRes.status === 200, `Status ${browseRes.status}`);
  let events = [];
  try { events = JSON.parse(browseRes.body); } catch(e) {}
  test('Browse returns array of events', Array.isArray(events) && events.length > 0, `Got ${events.length} events`);
  const targetEvent = events.find(e => !e.seatedRegistrations) || events[0];
  const eventId = targetEvent._id;
  console.log(`     → Testing with: "${targetEvent.eventName}" (${eventId})`);

  // Search events
  const searchRes = await req('GET', '/searchEvent?event_name=Tech', null, bobCookie);
  test('GET /searchEvent?event_name=Tech', searchRes.status === 200, `Status ${searchRes.status}`);

  // Use an event that Bob hasn't registered for yet
  // Alice's seed registers for events[0], Bob for events[1] — use a fresh event
  // Actually, pick the event Bob doesn't have an existing seeded booking for
  // Seed creates: alice→event[0], bob→event[1] both as 'Booked'
  // So we need event[0] for Bob (who doesn't have event[0] seeded)
  const bobEventId = events[0]._id; // Bob has event[1] seeded; event[0] is safe
  const aliceEventId = events[1] ? events[1]._id : events[0]._id;

  // Register Bob for event[0] (not pre-seeded)
  const registerRes = await req('POST', `/registerEvent/${bobEventId}`, { seats: 1 }, bobCookie);
  test('POST /registerEvent/:id (register Bob)', registerRes.status === 200, `Status ${registerRes.status}: ${registerRes.body.trim()}`);

  // Register duplicate (should fail)
  const registerDup = await req('POST', `/registerEvent/${bobEventId}`, { seats: 1 }, bobCookie);
  test('POST /registerEvent/:id (duplicate, should fail)', registerDup.status === 400 && registerDup.body.includes('Already Registered'), `Status ${registerDup.status}: ${registerDup.body.trim()}`);

  // User history
  const histRes = await req('POST', '/userHistory', null, bobCookie);
  let histData = [];
  try { histData = JSON.parse(histRes.body); } catch(e) {}
  test('POST /userHistory', histRes.status === 200 && histData.length > 0, `Status ${histRes.status}, records: ${histData.length}`);

  // Cancel registration
  const cancelRes = await req('POST', `/cancelEvent/${bobEventId}`, null, bobCookie);
  test('POST /cancelEvent/:id (cancel Bob)', cancelRes.status === 200, `Status ${cancelRes.status}: ${cancelRes.body.trim()}`);

  // Cancel again (duplicate cancel should fail)
  const cancelDup = await req('POST', `/cancelEvent/${bobEventId}`, null, bobCookie);
  test('POST /cancelEvent/:id (duplicate cancel, should fail)', cancelDup.status === 400, `Status ${cancelDup.status}`);

  // ─── CREATOR ──────────────────────────────────────────────────────────────
  console.log('\n── CREATOR ─────────────────────────────────────────────');

  // Create event
  const futureDate = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
  const createRes = await req('POST', '/createEvent', {
    eventName: 'API Test Event', maxSeats: 100, AvailableSeats: 100,
    Date: futureDate, venue: 'API Hall', Description: 'Testing', price: 100
  }, creatorCookie);
  test('POST /createEvent', createRes.status === 200, `Status ${createRes.status}: ${createRes.body.trim()}`);

  // Get creator history (list of creator's events)
  const historyRes = await req('GET', '/history', null, creatorCookie);
  test('GET /history (creator events)', historyRes.status === 200, `Status ${historyRes.status}`);
  let creatorEvents = [];
  try { creatorEvents = JSON.parse(historyRes.body); } catch(e) {}
  const newEvent = creatorEvents.find(e => e.eventName === 'API Test Event');
  console.log(`     → Creator events: ${creatorEvents.length} | New event: ${newEvent?._id}`);

  if (newEvent) {
    // View event (creator-only route)
    const viewRes = await req('GET', `/viewEvent/${newEvent._id}`, null, creatorCookie);
    test('GET /viewEvent/:id (creator)', viewRes.status === 200, `Status ${viewRes.status}: ${viewRes.body.trim().substring(0, 50)}`);

    // Update event (PUT method)
    const updateRes = await req('PUT', `/updateEvent/${newEvent._id}`, { venue: 'Updated Hall' }, creatorCookie);
    test('PUT /updateEvent/:id', updateRes.status === 200, `Status ${updateRes.status}: ${updateRes.body.trim()}`);

    // Delete event (DELETE method — soft cancel)
    const deleteRes = await req('DELETE', `/deleteEvent/${newEvent._id}`, null, creatorCookie);
    test('DELETE /deleteEvent/:id', deleteRes.status === 200, `Status ${deleteRes.status}: ${deleteRes.body.trim()}`);
  }

  // ─── ADMIN ────────────────────────────────────────────────────────────────
  console.log('\n── ADMIN ───────────────────────────────────────────────');

  // View all users
  const usersRes = await req('GET', '/view/users', null, adminCookie);
  test('GET /view/users', usersRes.status === 200, `Status ${usersRes.status}`);

  // View all creators
  const creatorsRes = await req('GET', '/view/creators', null, adminCookie);
  test('GET /view/creators', creatorsRes.status === 200, `Status ${creatorsRes.status}`);

  // View all events
  const eventsRes = await req('GET', '/view/events', null, adminCookie);
  test('GET /view/events (admin)', eventsRes.status === 200, `Status ${eventsRes.status}`);
  let adminEvents = [];
  try { adminEvents = JSON.parse(eventsRes.body); } catch(e) {}

  // View event by ID
  if (adminEvents.length > 0) {
    const viewByIdRes = await req('GET', `/view/events/${adminEvents[0]._id}`, null, adminCookie);
    test('GET /view/events/:id (admin)', viewByIdRes.status === 200, `Status ${viewByIdRes.status}`);

    // Remove/cancel an event (PUT)
    const removeRes = await req('PUT', `/remove/event/${adminEvents[0]._id}`, null, adminCookie);
    test('PUT /remove/event/:id', removeRes.status === 200, `Status ${removeRes.status}: ${removeRes.body.trim()}`);

    // View events by status (query param must be ?status=true or ?status=false)
    const statusRes = await req('GET', '/view/events/status?status=true', null, adminCookie);
    test('GET /view/events/status?status=true', statusRes.status === 200, `Status ${statusRes.status}: ${statusRes.body.trim().substring(0, 60)}`);
  }

  // Find unverified creators (check creators list for pending ones)
  let unverifiedCreatorId = null;
  try {
    const allCreators = JSON.parse(creatorsRes.body);
    const unverified = allCreators.find(c => !c.verified);
    unverifiedCreatorId = unverified?._id;
  } catch(e) {}

  if (unverifiedCreatorId) {
    // validCreatorSchema requires ?status=true or ?status=false query param
    const verifyRes = await req('PUT', `/admin/validCreator/${unverifiedCreatorId}?status=true`, null, adminCookie);
    test('PUT /admin/validCreator/:id?status=true', verifyRes.status === 200, `Status ${verifyRes.status}: ${verifyRes.body.trim()}`);
  } else {
    console.log('     → No unverified creators to test validCreator endpoint');
  }

  // ─── LOGOUT ───────────────────────────────────────────────────────────────
  console.log('\n── LOGOUT ──────────────────────────────────────────────');

  const logoutRes = await req('POST', '/logout', null, aliceCookie);
  test('POST /logout', logoutRes.status === 200, `Status ${logoutRes.status}: ${logoutRes.body.trim()}`);

  const logoutCreator = await req('POST', '/logout', null, creatorCookie);
  test('POST /logout (creator)', logoutCreator.status === 200, `Status ${logoutCreator.status}`);

  // ─── SUMMARY ──────────────────────────────────────────────────────────────
  const total = passed + failed;
  console.log('\n════════════════════════════════════════════════════════');
  console.log(`  Results: ${passed}/${total} passed`);
  if (failed === 0) {
    console.log('\n🎉  ALL TESTS PASSED! Backend is fully operational.\n');
  } else {
    console.log(`\n⚠️   ${failed} test(s) failed — review ❌ above.\n`);
  }
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(e => { console.error('Fatal error:', e.message, e.stack); process.exit(1); });

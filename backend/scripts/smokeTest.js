const BASE = 'http://localhost:3000';

let pass = 0;
let fail = 0;
const results = [];

async function call(method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // non-json response
  }
  return { status: res.status, json };
}

function check(name, ok, detail = '') {
  if (ok) pass++;
  else fail++;
  results.push({ ok, name, detail });
}

function line() {
  process.stdout.write('─'.repeat(60) + '\n');
}

async function main() {
  const ts = Date.now();
  const name = `smoke_${ts}`;
  const email = `smoke_${ts}@e.com`;
  const password = 'secret123';

  line();
  process.stdout.write('[1] GET /api/health\n');
  {
    const r = await call('GET', '/api/health');
    check('health returns 200 + ok', r.status === 200 && r.json?.data?.status === 'ok');
    process.stdout.write(`   status=${r.status} uptime=${r.json?.data?.uptime?.toFixed(2)}s\n`);
  }

  line();
  process.stdout.write('[2] POST /api/auth/register\n');
  let userId;
  {
    const r = await call('POST', '/api/auth/register', {
      body: { username: name, email, password },
    });
    check('register new user returns 201', r.status === 201 && r.json?.success);
    userId = r.json?.data?.user?.id;
    process.stdout.write(`   status=${r.status} id=${userId} username=${r.json?.data?.user?.username}\n`);
  }
  {
    const r = await call('POST', '/api/auth/register', {
      body: { username: name, email: 'dup@e.com', password },
    });
    check('duplicate username → 409', r.status === 409 && r.json?.error?.includes('用户名'));
    process.stdout.write(`   dup username status=${r.status} error="${r.json?.error}"\n`);
  }
  {
    const r = await call('POST', '/api/auth/register', {
      body: { username: 'ab', email: 'bad', password: '12' },
    });
    check('bad fields → 400', r.status === 400 && r.json?.error);
    process.stdout.write(`   bad fields status=${r.status} error="${r.json?.error}"\n`);
  }

  line();
  process.stdout.write('[3] POST /api/auth/login\n');
  let token;
  {
    const r = await call('POST', '/api/auth/login', { body: { username: name, password } });
    check('login success → token + user', r.status === 200 && typeof r.json?.data?.token === 'string');
    token = r.json?.data?.token;
    process.stdout.write(`   status=${r.status} token=${token?.slice(0, 20)}...\n`);
  }
  {
    const r = await call('POST', '/api/auth/login', { body: { username: name, password: 'wrong' } });
    check('wrong password → 401', r.status === 401);
    process.stdout.write(`   wrong pwd status=${r.status} error="${r.json?.error}"\n`);
  }
  {
    const r = await call('POST', '/api/auth/login', { body: { username: 'nosuch_' + ts, password } });
    check('unknown user → 401 (no enumeration)', r.status === 401);
    process.stdout.write(`   unknown user status=${r.status} error="${r.json?.error}"\n`);
  }

  line();
  process.stdout.write('[4] POST /api/posts (create)\n');
  {
    const r = await call('POST', '/api/posts', {
      body: { title: '未登录创建', content: 'x' },
    });
    check('no auth → 401', r.status === 401);
    process.stdout.write(`   no auth status=${r.status} error="${r.json?.error}"\n`);
  }
  let postAId;
  {
    const r = await call('POST', '/api/posts', {
      token,
      body: {
        title: '# Markdown 标题测试',
        content: '## 二级\n\n正文段落，带 **加粗** 与 `代码`。\n\n- 列表 1\n- 列表 2',
        category: '技术',
        tags: ['markdown', '测试'],
        cover: 'https://example.com/c.jpg',
      },
    });
    check('create ok → 201 + author attached', r.status === 201 && r.json?.data?.post?.author?.id === userId);
    postAId = r.json?.data?.post?.id;
    process.stdout.write(`   status=${r.status} id=${postAId} cat=${r.json?.data?.post?.category} tags=${JSON.stringify(r.json?.data?.post?.tags)}\n`);
  }
  let postBId;
  {
    const r = await call('POST', '/api/posts', {
      token,
      body: { title: '随笔一则', content: '关于生活的随笔', category: '生活' },
    });
    postBId = r.json?.data?.post?.id;
    check('create second post (category=生活)', r.status === 201);
    process.stdout.write(`   status=${r.status} id=${postBId}\n`);
  }

  line();
  process.stdout.write('[5] GET /api/posts (list / filter / search / pagination)\n');
  {
    const r = await call('GET', '/api/posts?page=1&pageSize=10');
    check('list page 1 ok', r.status === 200 && Array.isArray(r.json?.data?.items));
    process.stdout.write(`   total=${r.json?.data?.total} returned=${r.json?.data?.items?.length}\n`);
  }
  {
    const r = await call('GET', '/api/posts?' + new URLSearchParams({ category: '技术' }));
    const ok = r.status === 200 && r.json?.data?.items?.some((p) => p.id === postAId);
    check('filter category=技术 includes new post', ok);
    process.stdout.write(`   total=${r.json?.data?.total} containsPostA=${r.json?.data?.items?.some((p) => p.id === postAId)}\n`);
  }
  {
    const r = await call('GET', '/api/posts?' + new URLSearchParams({ keyword: 'Markdown' }));
    const ok = r.status === 200 && r.json?.data?.items?.some((p) => p.id === postAId);
    check('keyword=Markdown hits new post', ok);
    process.stdout.write(`   total=${r.json?.data?.total} ids=${r.json?.data?.items?.map((i) => i.id).join(',')}\n`);
  }
  {
    const r = await call('GET', '/api/posts?page=99&pageSize=10');
    check('page out of range → empty items, no crash', r.status === 200 && r.json?.data?.items?.length === 0);
    process.stdout.write(`   total=${r.json?.data?.total} returned=${r.json?.data?.items?.length}\n`);
  }

  line();
  process.stdout.write('[6] GET /api/posts/:id (+ views increment)\n');
  {
    const r1 = await call('GET', `/api/posts/${postAId}`);
    const v1 = r1.json?.data?.post?.views;
    const r2 = await call('GET', `/api/posts/${postAId}`);
    const v2 = r2.json?.data?.post?.views;
    check('views auto-increments on each read', r1.status === 200 && r2.status === 200 && v2 === v1 + 1);
    process.stdout.write(`   first=${v1} second=${v2}\n`);
  }
  {
    const r = await call('GET', '/api/posts/999999');
    check('nonexistent → 404', r.status === 404);
    process.stdout.write(`   status=${r.status} error="${r.json?.error}"\n`);
  }
  {
    const r = await call('GET', '/api/posts/abc');
    check('non-numeric id → 400', r.status === 400);
    process.stdout.write(`   status=${r.status} error="${r.json?.error}"\n`);
  }

  line();
  process.stdout.write('[7] PUT /api/posts/:id (update + ownership)\n');
  {
    const r = await call('PUT', `/api/posts/${postAId}`, {
      token,
      body: { title: '修改后的标题', tags: ['updated'] },
    });
    check('own post update ok', r.status === 200 && r.json?.data?.post?.title === '修改后的标题');
    process.stdout.write(`   status=${r.status} title="${r.json?.data?.post?.title}" tags=${JSON.stringify(r.json?.data?.post?.tags)}\n`);
  }
  // create second user to test 403
  const otherName = `other_${ts}`;
  await call('POST', '/api/auth/register', {
    body: { username: otherName, email: `${otherName}@e.com`, password },
  });
  const otherLogin = await call('POST', '/api/auth/login', {
    body: { username: otherName, password },
  });
  const otherToken = otherLogin.json?.data?.token;
  {
    const r = await call('PUT', `/api/posts/${postAId}`, {
      token: otherToken,
      body: { title: 'hijack' },
    });
    check('update others → 403', r.status === 403);
    process.stdout.write(`   status=${r.status} error="${r.json?.error}"\n`);
  }
  {
    const r = await call('PUT', `/api/posts/${postAId}`, {
      body: { title: 'no auth' },
    });
    check('update without auth → 401', r.status === 401);
    process.stdout.write(`   no auth status=${r.status}\n`);
  }

  line();
  process.stdout.write('[8] DELETE /api/posts/:id\n');
  {
    const r = await call('DELETE', `/api/posts/${postAId}`, { token: otherToken });
    check('delete others → 403', r.status === 403);
    process.stdout.write(`   others status=${r.status}\n`);
  }
  {
    const r = await call('DELETE', `/api/posts/${postBId}`, { token });
    check('delete own ok', r.status === 200);
    process.stdout.write(`   own status=${r.status}\n`);
  }
  {
    const r = await call('GET', `/api/posts/${postBId}`);
    check('deleted → 404 on subsequent read', r.status === 404);
    process.stdout.write(`   re-read status=${r.status}\n`);
  }
  // cleanup
  await call('DELETE', `/api/posts/${postAId}`, { token });

  line();
  process.stdout.write('\nSUMMARY\n');
  line();
  for (const r of results) {
    process.stdout.write(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.name}\n`);
  }
  process.stdout.write(`\n${pass} passed, ${fail} failed\n`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('test runner crashed:', err);
  process.exit(2);
});

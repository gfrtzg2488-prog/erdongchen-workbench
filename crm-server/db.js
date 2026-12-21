/* 启程 CRM · 数据层（零依赖 · JSON 持久化 · 兼容 Node 18+） */
'use strict';

const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');

const DATA_DIR = process.env.CRM_DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = process.env.CRM_DATA || path.join(DATA_DIR, 'crm.json');
const SEED_FILE = path.join(__dirname, 'seed.json');

const DEFAULT_PWD = '123456';

/* ── 密码 ─────────────────────────────────── */
function hashPassword(pwd) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(pwd, salt, 32).toString('hex');
}
function verifyPassword(pwd, stored) {
  if (!stored || stored.indexOf(':') < 0) return false;
  try {
    const [salt, hash] = stored.split(':');
    const a = Buffer.from(crypto.scryptSync(pwd, salt, 32).toString('hex'), 'hex');
    const b = Buffer.from(hash, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch (e) { return false; }
}

/* ── 字典 ─────────────────────────────────── */
const META = {
  roles: {
    admin: { key: 'admin', name: '设置权限', short: '设置', desc: '系统管理员：全部数据 + 角色权限与账号设置', scope: 'all', color: '#1f4ed8' },
    manager: { key: 'manager', name: '管理权限', short: '管理', desc: '团队管理：本团队数据 + 客户/项目审批', scope: 'team', color: '#0f766e' },
    sales: { key: 'sales', name: '销售权限', short: '销售', desc: '销售：仅本人负责的客户与项目', scope: 'self', color: '#b45309' }
  },
  roleList: ['业主/甲方', '总包方', '分包方', '设计院', '监理单位', '经销商', '终端用户'],
  tiers: ['战略客户', '重点客户', '普通客户', '潜在客户', '待观察'],
  scales: ['大型', '中型', '小型', '微型'],
  industries: ['房屋建筑', '市政工程', '公路桥梁', '轨道交通', '水利水电', '电力能源', '石油化工', '冶金工业', '环保水务', '医院医疗', '教育科研', '商业综合体', '酒店文旅', '数据中心', '工业厂房', '装饰装修', '其他'],
  titles: ['董事长', '总经理', '副总经理', '部门经理', '项目经理', '采购经理', '技术总工', '设计总监', '其他'],
  decision: ['决策人', '影响人', '使用人', '把关人'],
  blood: ['强', '中', '弱'],
  status: ['跟进中', '已成交', '已搁置', '公海'],
  approval: ['已通过', '待审批', '已驳回'],
  sources: ['展会', '官网询盘', '老客户转介绍', '电话开发', '陌生拜访', '线上投放', '合作伙伴'],
  natures: ['有限责任公司', '股份有限公司', '国有企业', '国有独资', '事业单位', '民营企业', '外资企业', '其他'],
  intents: ['高', '中', '低'],
  stages: ['线索', '跟进中', '立项', '挂起'],
  fconf: ['高', '中', '低'],
  ways: ['电话', '微信', '拜访', '会议', '邮件', '其他'],
  cats: {
    A: { key: 'A', name: '结单', freq: 7, desc: '已签约结单，持续维护与复购' },
    B: { key: 'B', name: '成交', freq: 7, desc: '已成交，交付与回款阶段' },
    C: { key: 'C', name: '重点', freq: 7, desc: '重点推进，7 天内必须沟通' },
    D: { key: 'D', name: '潜在', freq: 14, desc: '潜在机会，14 天内沟通' },
    E: { key: 'E', name: '一般', freq: 21, desc: '一般机会，21 天内沟通' },
    F: { key: 'F', name: '输单', freq: null, desc: '已输单，不纳入沟通考核' }
  },
  catKeys: ['A', 'B', 'C', 'D', 'E', 'F'],
  ptypes: ['新建项目', '改扩建项目', '技改项目', '维保项目', '集采项目', '分包项目', 'EPC 总承包', '设计咨询', '其他'],
  perms: [
    { key: 'cust.view', name: '客户查看', group: '客户管理' },
    { key: 'cust.edit', name: '客户新增/编辑', group: '客户管理' },
    { key: 'cust.del', name: '客户删除', group: '客户管理' },
    { key: 'cust.export', name: '客户导出', group: '客户管理' },
    { key: 'cust.approve', name: '客户审批', group: '客户管理' },
    { key: 'cust.pool', name: '公海领取/退回', group: '客户管理' },
    { key: 'proj.view', name: '项目查看', group: '项目管理' },
    { key: 'proj.edit', name: '项目新增/编辑', group: '项目管理' },
    { key: 'proj.cat', name: '项目类别调整', group: '项目管理' },
    { key: 'proj.approve', name: '项目报备审批', group: '项目管理' },
    { key: 'set.role', name: '角色权限设置', group: '系统设置' },
    { key: 'set.user', name: '账号管理', group: '系统设置' }
  ],
  regHeads: [
    '序号', '客户名称', '客户编号', '渠道角色', '所属行业', '客户规模', '客户分层', '所在省份', '所在城市',
    '详细地址', '单位性质', '主营产品', '关键联系人', '联系人职务', '联系电话', '决策角色', '关系紧密度',
    '合作意向', '预计年采购额(万)', '历史成交额(万)', '客户来源', '负责人', '所属团队', '协同人',
    '客户状态', '审批状态', '最近跟进', '下次跟进', '未跟进天数', '建档日期', '备注'
  ]
};

function defaultPerms(role) {
  const out = {};
  META.perms.forEach(p => { out[p.key] = false; });
  if (role === 'admin') META.perms.forEach(p => { out[p.key] = true; });
  else if (role === 'manager') {
    ['cust.view', 'cust.edit', 'cust.export', 'cust.approve', 'cust.pool',
      'proj.view', 'proj.edit', 'proj.cat', 'proj.approve'].forEach(k => { out[k] = true; });
  } else {
    ['cust.view', 'cust.edit', 'cust.pool', 'proj.view', 'proj.edit'].forEach(k => { out[k] = true; });
  }
  return out;
}

/* ── 种子 → 运行时结构 ─────────────────────── */
function j(v, fb) {
  if (Array.isArray(v)) return v;
  try { return v ? JSON.parse(v) : fb; } catch (e) { return fb; }
}
function buildFromSeed() {
  const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  const perms = { admin: {}, manager: {}, sales: {} };
  ['admin', 'manager', 'sales'].forEach(r => { perms[r] = defaultPerms(r); });
  (seed.perms || []).forEach(p => {
    if (!perms[p.role]) perms[p.role] = {};
    perms[p.role][p.pkey] = !!p.granted;
  });

  return {
    version: 1,
    teams: seed.teams.map(t => ({ id: t.id, name: t.name })),
    users: seed.users.map(u => ({
      id: u.id, name: u.name, username: u.username, role: u.role,
      team: u.team, post: u.post, active: 1, pwd: hashPassword(DEFAULT_PWD)
    })),
    customers: seed.customers.map(r => ({
      id: r.id, code: r.code, name: r.name, role: r.role, industry: r.industry, scale: r.scale, tier: r.tier,
      province: r.province, city: r.city, address: r.address, nature: r.nature, products: r.products,
      contact: r.contact, title: r.title, phone: r.phone, decision: r.decision, blood: r.blood, intent: r.intent,
      amount: r.amount, dealAmount: r.deal_amount, source: r.source, owner: r.owner, team: r.team,
      status: r.status, approval: r.approval, lastFollow: r.last_follow, nextFollow: r.next_follow,
      createdAt: r.created_at, remark: r.remark,
      collaborators: j(r.collaborators, []), contacts: j(r.contacts, [])
    })),
    projects: seed.projects.map(r => ({
      id: r.id, name: r.name, customerId: r.customer_id, cat: r.cat, type: r.type, amount: r.amount,
      province: r.province, city: r.city, address: r.address,
      bidAt: r.bid_at, reportAt: r.report_at, renewAt: r.renew_at, approval: r.approval,
      owner: r.owner, team: r.team, lastContact: r.last_contact, createdAt: r.created_at,
      logs: j(r.logs, [])
    })),
    foresees: seed.foresees.map(r => ({
      id: r.id, name: r.name, customerId: r.customer_id, type: r.type, amount: r.amount,
      stage: r.stage, expectAt: r.expect_at, confidence: r.confidence, status: r.status,
      owner: r.owner, team: r.team, note: r.note, createdAt: r.created_at
    })),
    follows: seed.follows.map(r => ({
      id: r.id, customerId: r.customer_id, at: r.at, by: r.by_user,
      way: r.way, content: r.content, nextAt: r.next_at
    })),
    perms,
    sessions: {},
    seq: {
      c: seed.customers.length + 1,
      p: seed.projects.length + 1,
      f: seed.foresees.length + 1,
      fl: seed.follows.length + 1
    }
  };
}

/* ── 加载 / 持久化 ─────────────────────────── */
let store;
let persistent = true;

function load() {
  try {
    if (fs.existsSync(DB_FILE)) {
      store = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      if (!store.customers || !store.projects) throw new Error('数据文件结构不完整');
      if (!store.sessions) store.sessions = {};
      if (!store.seq) store.seq = { c: 1, p: 1, f: 1, fl: 1 };
      return;
    }
  } catch (e) {
    /* 数据文件损坏时先改名备份，避免被种子数据直接覆盖 */
    try {
      if (fs.existsSync(DB_FILE)) {
        fs.renameSync(DB_FILE, DB_FILE + '.broken-' + Date.now());
        console.warn('[db] 数据文件损坏，已备份为 ' + path.basename(DB_FILE) + '.broken-*');
      }
    } catch (e2) { /* 忽略备份失败 */ }
    if (process.env.CRM_DEBUG) console.warn('[db] 使用种子数据重建：' + e.message);
  }
  store = buildFromSeed();
  persist();
}

function persist() {
  if (!persistent) return;
  try {
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store));
    fs.renameSync(tmp, DB_FILE);
  } catch (e) {
    persistent = false;
    if (process.env.CRM_DEBUG) console.warn('[db] 持久化不可用，转为内存模式：' + e.message);
  }
}

load();

/* ── 查询辅助 ─────────────────────────────── */
function byId(list, id) {
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
function nextSeq(k) {
  const n = store.seq[k] || 1;
  store.seq[k] = n + 1;
  return n;
}
function userById(id) { return byId(store.users, id); }
function username(name) {
  for (let i = 0; i < store.users.length; i++) if (store.users[i].username === name) return store.users[i];
  return null;
}
function teamById(id) {
  for (let i = 0; i < store.teams.length; i++) if (store.teams[i].id === id) return store.teams[i];
  return null;
}
function permsOf(role) { return store.perms[role] || {}; }

module.exports = {
  store, persist, META, defaultPerms, hashPassword, verifyPassword,
  byId, nextSeq, userById, username, teamById, permsOf, DB_FILE,
  isPersistent: () => persistent, DEFAULT_PWD
};

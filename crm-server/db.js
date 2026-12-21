'use strict';
/**
 * 数据层：零依赖 JSON 持久化 + 字典 + 权限模型 + 脱敏种子数据
 * 兼容 Node 18+
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = process.env.CRM_DATA || path.join(DATA_DIR, 'crm.json');
const DEFAULT_PWD = '123456';

/* ---------------- 字典 ---------------- */

const META = {
  roles: {
    admin: { key: 'admin', name: '设置权限', tier: '设置', scope: 'all', desc: '全模块可见可改，含账号与权限配置' },
    manager: { key: 'manager', name: '管理权限', tier: '管理', scope: 'team', desc: '本团队数据全流程管理，含审批' },
    sales: { key: 'sales', name: '销售权限', tier: '销售', scope: 'self', desc: '仅本人名下客户与项目' }
  },
  permKeys: [
    { key: 'cust.view', name: '查看客户', group: '客户' },
    { key: 'cust.edit', name: '新建/编辑客户', group: '客户' },
    { key: 'cust.del', name: '删除客户', group: '客户' },
    { key: 'cust.export', name: '导出客户', group: '客户' },
    { key: 'cust.approve', name: '客户转公海审批', group: '客户' },
    { key: 'cust.pool', name: '查看公海客户', group: '客户' },
    { key: 'proj.view', name: '查看项目', group: '项目' },
    { key: 'proj.edit', name: '新建/编辑项目', group: '项目' },
    { key: 'proj.cat', name: '调整项目类别', group: '项目' },
    { key: 'proj.approve', name: '项目报备审批', group: '项目' },
    { key: 'set.role', name: '角色与权限配置', group: '设置' },
    { key: 'set.user', name: '用户与团队管理', group: '设置' }
  ],
  ctypes: ['终端客户', '经销商', '工程商', '设计院', '总包方', '电商客户'],
  levels: ['A 战略', 'B 重点', 'C 普通', 'D 观察'],
  regions: ['华东', '华南', '华北', '华中', '西南', '西北', '东北'],
  industries: ['酒店', '办公', '商业综合体', '医疗', '教育', '住宅', '工业厂房'],
  sources: ['展会', '老客户转介绍', '官网咨询', '电话开发', '上门拜访', '电商平台', '渠道推荐'],
  channels: ['直销', '分销', '工程配套', '电商'],
  coStatuses: ['未合作', '试单中', '合作中', '暂停合作'],
  custStatuses: ['私海', '公海'],
  cats: {
    A: { key: 'A', name: '结单', freq: 7, color: 'green' },
    B: { key: 'B', name: '成交', freq: 7, color: 'blue' },
    C: { key: 'C', name: '重点', freq: 7, color: 'orange' },
    D: { key: 'D', name: '潜在', freq: 14, color: 'purple' },
    E: { key: 'E', name: '一般', freq: 21, color: 'gray' },
    F: { key: 'F', name: '输单', freq: null, color: 'red' }
  },
  stages: ['信息收集', '方案设计', '报价中', '已投标', '商务谈判', '待签约'],
  regHeads: [
    '客户编号', '客户名称', '客户简称', '客户类型', '客户等级', '所属区域', '省份', '城市',
    '所属行业', '客户来源', '渠道类型', '决策人', '联系人', '职位', '联系电话', '邮箱',
    '详细地址', '项目数量', '预估年采购额', '已成交金额', '合作状态', '客户状态', '归属销售',
    '归属团队', '首次接触时间', '最近跟进时间', '下次跟进时间', '跟进次数', '客户标签', '备注', '创建时间'
  ]
};

const defaultPerms = {
  admin: {
    'cust.view': true, 'cust.edit': true, 'cust.del': true, 'cust.export': true,
    'cust.approve': true, 'cust.pool': true, 'proj.view': true, 'proj.edit': true,
    'proj.cat': true, 'proj.approve': true, 'set.role': true, 'set.user': true
  },
  manager: {
    'cust.view': true, 'cust.edit': true, 'cust.del': false, 'cust.export': true,
    'cust.approve': true, 'cust.pool': true, 'proj.view': true, 'proj.edit': true,
    'proj.cat': true, 'proj.approve': true, 'set.role': false, 'set.user': false
  },
  sales: {
    'cust.view': true, 'cust.edit': true, 'cust.del': false, 'cust.export': false,
    'cust.approve': false, 'cust.pool': false, 'proj.view': true, 'proj.edit': true,
    'proj.cat': false, 'proj.approve': false, 'set.role': false, 'set.user': false
  }
};

/* ---------------- 密码 ---------------- */

function hashPassword(pwd) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(pwd), salt, 32).toString('hex');
  return salt + ':' + hash;
}

function verifyPassword(pwd, stored) {
  if (!stored || stored.indexOf(':') < 0) return false;
  const [salt, hash] = stored.split(':');
  const calc = crypto.scryptSync(String(pwd), salt, 32);
  const want = Buffer.from(hash, 'hex');
  if (calc.length !== want.length) return false;
  return crypto.timingSafeEqual(calc, want);
}

/* ---------------- 种子数据（全部为虚构样例） ---------------- */

const FAKE_COMPANIES = [
  '华澜酒店管理集团', '恒晟商业置业', '东启机电工程', '新锐装饰设计院', '远洋建筑总包',
  '博雅医疗投资', '锦程教育集团', '云峰科技园区', '双鹤酒店用品', '汇通工程配套',
  '嘉禾商业运营', '中泰智能楼宇', '青岚建筑设计', '海纳工业设备', '瑞和置业发展',
  '明德医院后勤', '万象办公空间', '天穹钢结构', '德胜机电安装', '嘉源连锁酒店'
];
const SURNAMES = ['张', '王', '李', '赵', '陈', '刘', '杨', '周', '吴', '徐', '孙', '马', '朱', '胡', '郭', '林', '何', '高', '罗', '郑'];
const GIVEN = ['伟', '芳', '娜', '敏', '静', '强', '磊', '洋', '勇', '艳', '杰', '娟', '涛', '明', '超', '霞', '平', '刚', '桂英', '建国'];

function pad(n, len) {
  let s = String(n);
  while (s.length < len) s = '0' + s;
  return s;
}

function dayShift(days, base) {
  const d = base ? new Date(base) : new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function buildFromSeed() {
  const now = Date.now();
  const teams = [
    { id: 1, name: '华东销售一部', leader: 2 },
    { id: 2, name: '华南销售部', leader: 4 },
    { id: 3, name: '工程渠道部', leader: 5 }
  ];
  const users = [
    { id: 1, username: 'admin', name: '系统管理员', role: 'admin', team: 1, pwd: hashPassword(DEFAULT_PWD), active: true },
    { id: 2, username: 'manager', name: '李经理', role: 'manager', team: 1, pwd: hashPassword(DEFAULT_PWD), active: true },
    { id: 3, username: 'sales01', name: '王销售', role: 'sales', team: 1, pwd: hashPassword(DEFAULT_PWD), active: true },
    { id: 4, username: 'manager2', name: '陈经理', role: 'manager', team: 2, pwd: hashPassword(DEFAULT_PWD), active: true },
    { id: 5, username: 'sales02', name: '赵销售', role: 'sales', team: 2, pwd: hashPassword(DEFAULT_PWD), active: true },
    { id: 6, username: 'sales03', name: '刘销售', role: 'sales', team: 3, pwd: hashPassword(DEFAULT_PWD), active: true }
  ];

  const salesPool = [3, 5, 6, 2, 4];
  const customers = [];
  const projects = [];
  const foresees = [];
  const follows = [];
  const catKeys = ['A', 'B', 'C', 'D', 'E', 'F'];
  const catDist = ['A', 'B', 'C', 'C', 'D', 'D', 'E', 'F'];

  for (let i = 0; i < 20; i++) {
    const id = i + 1;
    const owner = salesPool[i % salesPool.length];
    const team = users.find(u => u.id === owner).team;
    const inPool = i >= 17;
    customers.push({
      id,
      code: 'KH' + pad(id, 4),
      name: FAKE_COMPANIES[i],
      shortName: FAKE_COMPANIES[i].slice(0, 4),
      ctype: META.ctypes[i % META.ctypes.length],
      level: META.levels[i % META.levels.length],
      region: META.regions[i % META.regions.length],
      province: ['上海', '广东', '北京', '湖北', '四川', '陕西', '辽宁'][i % 7],
      city: ['上海', '深圳', '北京', '武汉', '成都', '西安', '沈阳'][i % 7],
      industry: META.industries[i % META.industries.length],
      source: META.sources[i % META.sources.length],
      channel: META.channels[i % META.channels.length],
      decisionMaker: SURNAMES[i % 20] + GIVEN[(i * 3) % 20] + '总',
      contact: SURNAMES[(i + 5) % 20] + GIVEN[(i * 7) % 20],
      contactTitle: ['采购经理', '项目负责人', '总经理', '工程总监', '设计总监'][i % 5],
      phone: '138****' + pad(1000 + i * 37, 4),
      email: 'contact' + id + '@example.com',
      address: '样例地址 ' + (i + 1) + ' 号',
      annualAmount: 300000 + (i % 7) * 250000,
      coStatus: META.coStatuses[i % META.coStatuses.length],
      status: inPool ? '公海' : '私海',
      owner: inPool ? null : owner,
      team,
      firstContact: dayShift(-300 + i * 7),
      lastFollow: dayShift(-(i % 25) - 1),
      followCount: (i % 9) + 1,
      tags: i % 3 === 0 ? '战略客户' : (i % 3 === 1 ? '价格敏感' : '老客户'),
      remark: '',
      createdAt: dayShift(-300 + i * 7)
    });
  }

  let pid = 0;
  customers.forEach((c, ci) => {
    const count = ci < 12 ? 1 : (ci < 17 ? 1 : 0);
    for (let k = 0; k < count; k++) {
      pid++;
      const cat = catDist[pid % catDist.length];
      const amount = 120000 + (pid % 9) * 80000;
      projects.push({
        id: pid,
        code: 'XM' + pad(pid, 4),
        name: c.shortName + '项目' + (k + 1) + '期',
        customerId: c.id,
        cat,
        stage: META.stages[pid % META.stages.length],
        dealAmount: cat === 'A' || cat === 'B' ? amount : 0,
        bidAmount: amount,
        bidAt: dayShift(-(pid % 60)),
        lastContact: dayShift(-(pid % 22)),
        winRate: [90, 75, 60, 40, 25, 0][catKeys.indexOf(cat)],
        owner: c.owner || 3,
        team: c.team,
        collaborators: [],
        competitor: pid % 4 === 0 ? '竞品甲' : '',
        contacts: c.contact,
        logs: [{ at: Date.now() - pid * 86400000, user: c.owner || 3, text: '初次沟通，了解需求与预算。' }],
        approved: cat !== 'F',
        createdAt: dayShift(-(pid % 60))
      });
    }
  });

  // 已成交客户的金额回写
  customers.forEach(c => {
    const sum = projects.filter(p => p.customerId === c.id && (p.cat === 'A' || p.cat === 'B'))
      .reduce((a, p) => a + p.dealAmount, 0);
    c.dealAmount = sum;
  });

  for (let i = 1; i <= 11; i++) {
    const c = customers[i % 20];
    foresees.push({
      id: i,
      code: 'KY' + pad(i, 4),
      name: c.shortName + '储备项目' + i,
      customerId: c.id,
      estAmount: 80000 + (i % 6) * 60000,
      estMonth: dayShift(60 + i * 15).slice(0, 7),
      confidence: [80, 60, 40, 20][i % 4],
      owner: c.owner || 3,
      team: c.team,
      remark: '',
      converted: false,
      createdAt: dayShift(-(i * 5))
    });
  }

  for (let i = 1; i <= 12; i++) {
    follows.push({
      id: i,
      customerId: customers[i % 20].id,
      user: customers[i % 20].owner || 3,
      type: ['电话', '拜访', '微信', '邮件'][i % 4],
      text: ['确认了下一批采购时间。', '客户反馈价格偏高，需申请支持。', '约了下周现场勘察。', '发送了产品资料与案例。'][i % 4],
      at: Date.now() - i * 86400000 * 2,
      nextAt: dayShift((i % 5) + 2)
    });
  }

  return {
    version: 1,
    teams,
    users,
    customers,
    projects,
    foresees,
    follows,
    perms: JSON.parse(JSON.stringify(defaultPerms)),
    sessions: {},
    revoked: {},
    seq: {
      c: customers.length,
      p: pid,
      f: foresees.length,
      fl: follows.length
    },
    createdAt: now
  };
}

/* ---------------- 存储 ---------------- */

let store = null;
let persistent = true;

function buildFromSeedAndSave() {
  store = buildFromSeed();
  persist();
  return store;
}

function load() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.customers)) {
        throw new Error('结构不完整');
      }
      // 补齐后续版本新增字段
      if (!parsed.revoked) parsed.revoked = {};
      if (!parsed.sessions) parsed.sessions = {};
      if (!parsed.seq) parsed.seq = { c: parsed.customers.length, p: parsed.projects.length, f: 0, fl: 0 };
      store = parsed;
      return store;
    }
  } catch (err) {
    const broken = DB_FILE + '.broken-' + Date.now();
    try {
      fs.renameSync(DB_FILE, broken);
      console.log('[db] 数据文件损坏，已备份为 ' + broken);
    } catch (e) {
      console.log('[db] 数据文件损坏且备份失败：' + e.message);
    }
  }
  return buildFromSeedAndSave();
}

function persist() {
  try {
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store), 'utf8');
    fs.renameSync(tmp, DB_FILE);
    persistent = true;
    return true;
  } catch (err) {
    persistent = false;
    console.log('[db] 写入失败，降级为内存模式：' + err.message);
    return false;
  }
}

function isPersistent() {
  return persistent;
}

/* ---------------- 查询辅助 ---------------- */

function byId(list, id) {
  return list.find(x => x.id === Number(id)) || null;
}

function nextSeq(kind) {
  store.seq[kind] = (store.seq[kind] || 0) + 1;
  return store.seq[kind];
}

function userById(id) {
  return byId(store.users, id);
}

function username(id) {
  const u = userById(id);
  return u ? u.name : '—';
}

function teamById(id) {
  return byId(store.teams, id);
}

function permsOf(role) {
  return store.perms[role] || defaultPerms[role] || {};
}

function can(user, key) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return permsOf(user.role)[key] === true;
}

function scopeOf(user) {
  const r = META.roles[user.role];
  return r ? r.scope : 'self';
}

// 客户是否在用户数据范围内
function inScope(user, row) {
  const scope = scopeOf(user);
  if (scope === 'all') return true;
  if (scope === 'team') return row.team === user.team;
  return row.owner === user.id;
}

function inScopeProject(user, row) {
  const scope = scopeOf(user);
  if (scope === 'all') return true;
  if (scope === 'team') return row.team === user.team;
  return row.owner === user.id || (Array.isArray(row.collaborators) && row.collaborators.indexOf(user.id) >= 0);
}

load();

module.exports = {
  store,
  getStore: () => store,
  persist,
  isPersistent,
  META,
  defaultPerms,
  hashPassword,
  verifyPassword,
  byId,
  nextSeq,
  userById,
  username,
  teamById,
  permsOf,
  can,
  scopeOf,
  inScope,
  inScopeProject,
  buildFromSeed,
  DB_FILE,
  DEFAULT_PWD
};

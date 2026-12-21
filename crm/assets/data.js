/* ============================================================
   启程 CRM · 演示数据层
   说明：全部为虚构示例数据，手机号已脱敏，金额单位为「万元」
   ============================================================ */
(function () {
  'use strict';

  var STORE_KEY = 'qicheng.crm.prototype.v2';

  /* ---------- 日期工具：以“今天”为基准生成相对日期 ---------- */
  function day(offset) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }
  function ym(offsetMonth, d) {
    var x = new Date();
    x.setDate(1);
    x.setMonth(x.getMonth() + offsetMonth);
    return x.toISOString().slice(0, 7) + '-' + String(d || 15).padStart(2, '0');
  }

  /* ---------- 团队 ---------- */
  var teams = [
    { id: 't0', name: '总部', leader: 'u1' },
    { id: 't1', name: '华东一组', leader: 'u2' },
    { id: 't2', name: '华南组', leader: 'u6' }
  ];

  /* ---------- 账号 ---------- */
  var users = [
    { id: 'u1', name: '陈立', role: 'admin', team: 't0', title: '运营负责人', account: 'chenli' },
    { id: 'u2', name: '王敏', role: 'manager', team: 't1', title: '华东一组组长', account: 'wangmin' },
    { id: 'u3', name: '李强', role: 'sales', team: 't1', title: '销售顾问', account: 'liqiang' },
    { id: 'u4', name: '赵蕾', role: 'sales', team: 't1', title: '销售顾问', account: 'zhaolei' },
    { id: 'u5', name: '周洋', role: 'sales', team: 't2', title: '销售顾问', account: 'zhouyang' },
    { id: 'u6', name: '孙浩', role: 'manager', team: 't2', title: '华南组组长', account: 'sunhao' }
  ];

  /* ---------- 客户 ---------- */
  var customers = [
    { id: 'c01', name: '杭州云枢智能科技有限公司', short: '云枢智能', industry: '工业软件', level: 'A', status: '跟进中', owner: 'u3', team: 't1', source: '转介绍', region: '杭州', contact: '周工', title: '信息化负责人', phone: '138****2043', amount: 286, createdAt: day(-124), lastFollow: day(-2), nextFollow: day(1), tags: ['重点客户', '多产品线'], remark: '集团级数字化项目，决策链较长，需求已确认。' },
    { id: 'c02', name: '苏州恒锐精密制造有限公司', short: '恒锐精密', industry: '高端制造', level: 'A', status: '已成交', owner: 'u2', team: 't1', source: '展会', region: '苏州', contact: '刘经理', title: '生产副总', phone: '139****7712', amount: 512, createdAt: day(-210), lastFollow: day(-9), nextFollow: day(6), tags: ['老客户', '可复购'], remark: '已完成一期交付，二期改造可预见。' },
    { id: 'c03', name: '宁波澜图新能源有限公司', short: '澜图新能源', industry: '新能源', level: 'B', status: '跟进中', owner: 'u4', team: 't1', source: '官网线索', region: '宁波', contact: '陈主管', title: '采购主管', phone: '137****5568', amount: 0, createdAt: day(-64), lastFollow: day(-5), nextFollow: day(-2), tags: ['预算待定'], remark: '关注交付周期，需补充同类案例。' },
    { id: 'c04', name: '上海级联数据服务有限公司', short: '级联数据', industry: '信息服务', level: 'B', status: '潜在', owner: 'u3', team: 't1', source: '电话开发', region: '上海', contact: '吴总', title: '总经理', phone: '136****1189', amount: 0, createdAt: day(-21), lastFollow: day(-13), nextFollow: day(0), tags: ['首次接触'], remark: '仅完成首次电话沟通，待确认负责人。' },
    { id: 'c05', name: '无锡万象环保工程有限公司', short: '万象环保', industry: '环保工程', level: 'C', status: '已流失', owner: 'u4', team: 't1', source: '展会', region: '无锡', contact: '顾工', title: '项目经理', phone: '135****9021', amount: 0, createdAt: day(-260), lastFollow: day(-88), nextFollow: null, tags: ['价格因素'], remark: '预算低于成本线，本期放弃。' },
    { id: 'c06', name: '合肥中科智测仪器有限公司', short: '中科智测', industry: '仪器仪表', level: 'B', status: '跟进中', owner: 'u2', team: 't1', source: '转介绍', region: '合肥', contact: '郑经理', title: '研发经理', phone: '133****4476', amount: 96, createdAt: day(-150), lastFollow: day(-4), nextFollow: day(3), tags: ['技术导向'], remark: '技术评审已过，等待商务流程。' },
    { id: 'c07', name: '广州南沙港联物流有限公司', short: '港联物流', industry: '物流仓储', level: 'C', status: '潜在', owner: 'u5', team: 't2', source: '官网线索', region: '广州', contact: '林主管', title: '信息部主管', phone: '130****6620', amount: 0, createdAt: day(-11), lastFollow: day(-6), nextFollow: day(4), tags: [], remark: '需求偏轻量，先建立联系。' },
    { id: 'c08', name: '深圳前海云链科技有限公司', short: '云链科技', industry: '供应链科技', level: 'A', status: '跟进中', owner: 'u5', team: 't2', source: '客户推荐', region: '深圳', contact: '黄总', title: '运营总监', phone: '188****3307', amount: 340, createdAt: day(-98), lastFollow: day(-1), nextFollow: day(2), tags: ['重点客户', '决策快'], remark: '已进入商务谈判，价格空间有限。' },
    { id: 'c09', name: '东莞恒达电子科技有限公司', short: '恒达电子', industry: '电子制造', level: 'B', status: '已成交', owner: 'u6', team: 't2', source: '展会', region: '东莞', contact: '何厂长', title: '厂长', phone: '137****8891', amount: 168, createdAt: day(-320), lastFollow: day(-16), nextFollow: day(9), tags: ['老客户'], remark: '年度维护合同到期前需回访。' },
    { id: 'c10', name: '厦门鹭海文旅发展有限公司', short: '鹭海文旅', industry: '文旅运营', level: 'C', status: '潜在', owner: 'u5', team: 't2', source: '电话开发', region: '厦门', contact: '苏经理', title: '市场经理', phone: '159****2245', amount: 0, createdAt: day(-33), lastFollow: day(-20), nextFollow: day(-6), tags: [], remark: '两次未接通，需换联系人。' },
    { id: 'c11', name: '南京磐石建筑设计院有限公司', short: '磐石设计院', industry: '建筑设计', level: 'B', status: '跟进中', owner: 'u4', team: 't1', source: '转介绍', region: '南京', contact: '许所长', title: '所长', phone: '139****6634', amount: 128, createdAt: day(-78), lastFollow: day(-3), nextFollow: day(5), tags: ['方案阶段'], remark: '方案已提交，等待院务会评审。' },
    { id: 'c12', name: '常州锐虎机电设备有限公司', short: '锐虎机电', industry: '机电设备', level: 'C', status: '跟进中', owner: 'u3', team: 't1', source: '官网线索', region: '常州', contact: '钱工', title: '设备主管', phone: '132****1178', amount: 0, createdAt: day(-45), lastFollow: day(-8), nextFollow: day(7), tags: ['小单'], remark: '单值较小，适合标准化产品。' },
    { id: 'c13', name: '成都天府数智园区运营有限公司', short: '天府数智园', industry: '园区运营', level: 'A', status: '跟进中', owner: 'u6', team: 't2', source: '展会', region: '成都', contact: '罗主任', title: '运营主任', phone: '136****9902', amount: 460, createdAt: day(-132), lastFollow: day(-2), nextFollow: day(1), tags: ['重点客户', '政府背景'], remark: '招投标流程中，需准备资质材料。' },
    { id: 'c14', name: '武汉长江智造装备有限公司', short: '长江智造', industry: '装备制造', level: 'B', status: '潜在', owner: 'u2', team: 't1', source: '客户推荐', region: '武汉', contact: '田经理', title: '项目办经理', phone: '133****5561', amount: 0, createdAt: day(-16), lastFollow: day(-7), nextFollow: day(2), tags: [], remark: '新联系人，需求初步沟通。' },
    { id: 'c15', name: '长沙星火教育科技有限公司', short: '星火教育', industry: '教育科技', level: 'C', status: '已流失', owner: 'u5', team: 't2', source: '电话开发', region: '长沙', contact: '谭老师', title: '运营负责人', phone: '158****4419', amount: 0, createdAt: day(-190), lastFollow: day(-120), nextFollow: null, tags: ['需求变更'], remark: '内部预算冻结，暂缓。' },
    { id: 'c16', name: '青岛蓝湾食品有限公司', short: '蓝湾食品', industry: '食品加工', level: 'B', status: '已成交', owner: 'u3', team: 't1', source: '转介绍', region: '青岛', contact: '曲经理', title: '供应链经理', phone: '135****7730', amount: 98, createdAt: day(-280), lastFollow: day(-12), nextFollow: day(12), tags: ['老客户'], remark: '使用稳定，可做案例背书。' },
    { id: 'c17', name: '济南鲁通供应链管理有限公司', short: '鲁通供应链', industry: '供应链管理', level: 'C', status: '跟进中', owner: 'u4', team: 't1', source: '官网线索', region: '济南', contact: '马经理', title: '商务经理', phone: '131****2264', amount: 0, createdAt: day(-56), lastFollow: day(-9), nextFollow: day(-3), tags: ['价格敏感'], remark: '比价中，需强化服务差异化。' },
    { id: 'c18', name: '天津滨海新材料有限公司', short: '滨海新材', industry: '新材料', level: 'B', status: '跟进中', owner: 'u6', team: 't2', source: '展会', region: '天津', contact: '魏总', title: '副总经理', phone: '138****6673', amount: 0, createdAt: day(-71), lastFollow: day(-4), nextFollow: day(8), tags: ['技术评估'], remark: '样机试用中，反馈良好。' },
    { id: 'c19', name: '北京中衡咨询有限公司', short: '中衡咨询', industry: '管理咨询', level: 'A', status: '已成交', owner: 'u2', team: 't1', source: '客户推荐', region: '北京', contact: '韩合伙人', title: '合伙人', phone: '186****3348', amount: 220, createdAt: day(-360), lastFollow: day(-18), nextFollow: day(15), tags: ['老客户', '可复购'], remark: '合作第三年，续约意愿明确。' },
    { id: 'c20', name: '杭州青禾数字营销有限公司', short: '青禾营销', industry: '营销服务', level: 'C', status: '潜在', owner: 'u4', team: 't1', source: '电话开发', region: '杭州', contact: '沈经理', title: '客户总监', phone: '187****8825', amount: 0, createdAt: day(-8), lastFollow: day(-2), nextFollow: day(0), tags: ['新线索'], remark: '初次接触，关注投放效率。' }
  ];

  /* ============================================================
     重点客户登记表 · 字段字典（与 31 列一一对应，序号自动生成）
     ============================================================ */
  var BLOOD = ['陌生', '认识', '熟络', '信任', '铁杆'];
  var DECISIONS = ['最终决策', '关键影响', '技术把关', '流程执行', '信息提供'];
  var SCALES = ['小型（<50人）', '中型（50-300人）', '大型（300-1000人）', '集团（>1000人）'];
  var SOURCES = ['官网线索', '电话开发', '展会', '转介绍', '客户推荐', '存量客户复购', '项目延伸', '年度续约', '样机试用', '新客户需求', '中标延伸', '方案延伸'];

  /* ============================================================
     项目报备综合管理表 · 字典（来源：项目综合管理表模版下拉）
     ============================================================ */
  var PROJECT_CATEGORIES = [
    { k: 'A', n: 'A · 结单', tone: 'teal', desc: '合同已执行完毕，已结单归档', freq: null },
    { k: 'B', n: 'B · 成交', tone: 'teal', desc: '已成交，待交付 / 待回款', freq: 7 },
    { k: 'C', n: 'C · 重点', tone: 'accent', desc: '重点项目，方案与商务推进中（1 周至少沟通 1 次）', freq: 7 },
    { k: 'D', n: 'D · 潜在', tone: 'amber', desc: '需求明确，待立项报备（2 周至少沟通 1 次）', freq: 14 },
    { k: 'E', n: 'E · 一般', tone: '', desc: '普通新增线索（3 周至少沟通 1 次）', freq: 21 },
    { k: 'F', n: 'F · 输单', tone: 'danger', desc: '已丢单 / 放弃，不再计入在跟', freq: null }
  ];
  var PROJECT_TYPES = ['广播', '会议', '广播+会议', '音响', '录播', '4K分布式', '灯光', '大屏', '音视频集成'];
  var CLIENT_ROLES = ['甲方', '设计院', '监理单位', '咨询造价', '总承包商', '弱电工程商', '核心成交客户'];
  var CONTACT_TITLES = ['老板', '老板娘', '总经理', '副总经理', '商务', '采购', '设计', '技术', '项目经理'];
  var INDUSTRIES = ['政府机关', '教育', '医疗', '制造业', '园区运营', '地产建筑', '交通物流', '能源电力',
    '文旅游乐', '酒店餐饮', '商业零售', '金融', '广电传媒', '科技互联网', '弱电工程', '设计院', '其他'];

  var CONTACT_FIELDS = [
    { k: 'name', n: '姓名', t: 'text' },
    { k: 'title', n: '职位', t: 'select', opts: CONTACT_TITLES },
    { k: 'phone', n: '联系方式', t: 'text', ph: '建议脱敏，如 138****0000' },
    { k: 'decision', n: '项目决定权', t: 'select', opts: DECISIONS },
    { k: 'blood', n: '血浓程度', t: 'select', opts: ['1', '2', '3', '4', '5'], label: '血浓程度（1 陌生 → 5 铁杆）' },
    { k: 'age', n: '年龄', t: 'number' },
    { k: 'personality', n: '性格', t: 'text' },
    { k: 'hobby', n: '喜好', t: 'text' },
    { k: 'relation', n: '关系', t: 'text' }
  ];

  var CUSTOMER_GROUPS = [
    { g: '基础档案', key: 'basic', fields: [
      { k: 'name', n: '客户名称', t: 'text', req: true, wide: true },
      { k: 'short', n: '客户简称', t: 'text' },
      { k: 'industry', n: '行业', t: 'select', opts: INDUSTRIES },
      { k: 'role', n: '类型', t: 'select', opts: CLIENT_ROLES, col: true, hint: '渠道角色' },
      { k: 'level', n: '客户分层', t: 'select', opts: ['A', 'B', 'C'] },
      { k: 'scale', n: '公司规模', t: 'select', opts: SCALES, col: true },
      { k: 'usage', n: '客户用量', t: 'text', col: true, ph: '如：月均 1.2 万套 / 年采购 200 台' },
      { k: 'region', n: '地区', t: 'text' },
      { k: 'address', n: '准确地址', t: 'text', wide: true, ph: '城市 + 区，门牌可留待补充' },
      { k: 'source', n: '客户来源', t: 'select', opts: SOURCES },
      { k: 'status', n: '客户状态', t: 'select', opts: ['潜在', '跟进中', '已成交', '已流失'], col: true },
      { k: 'owner', n: '负责人', t: 'owner', col: true },
      { k: 'nextFollow', n: '下次跟进', t: 'date' },
      { k: 'remark', n: '备注', t: 'textarea', wide: true }
    ]},
    { g: '关系网与决策链', key: 'relation', fields: [
      { k: 'network', n: '关系网', t: 'textarea', wide: true, ph: '决策链、关键人、介绍人、内部支持者与反对者' },
      { k: 'visitedHQ', n: '是否来过总部', t: 'select', opts: ['否', '是'] },
      { k: 'referral', n: '是否转介绍', t: 'select', opts: ['否', '是'] },
      { k: 'contacts', n: '联系人（可多个）', t: 'contacts' }
    ]},
    { g: '客情与动作', key: 'care', fields: [
      { k: 'care', n: '客情', t: 'textarea', wide: true, ph: '当前客情状态、维护动作与频次' },
      { k: 'gift', n: '客情投入（原「水果」）', t: 'text', col: true, ph: '如：季度水果 + 节日礼盒，年度约 0.8 万' },
      { k: 'visits', n: '有效拜访次数', t: 'number', col: true }
    ]},
    { g: '产出与竞争', key: 'output', fields: [
      { k: 'planOut', n: '是否产出方案', t: 'select', opts: ['否', '是'] },
      { k: 'budget', n: '是否有标底', t: 'select', opts: ['否', '是'], hint: '是否已掌握预算 / 底价' },
      { k: 'oppCount', n: '在跟商机数量（个）', t: 'number', col: true },
      { k: 'competitor', n: '竞品', t: 'text', col: true },
      { k: 'followingProject', n: '在跟进项目', t: 'text', col: true },
      { k: 'history', n: '历史成交项目及品牌', t: 'textarea', wide: true },
      { k: 'systems', n: '合作系统', t: 'text' }
    ]},
    { g: '经营结果', key: 'result', fields: [
      { k: 'amount25', n: '25 年成交金额（万）', t: 'number', col: true },
      { k: 'amount26', n: '26 年成交金额（万）', t: 'number', col: true },
      { k: 'lostReason', n: '不合作原因', t: 'text', wide: true }
    ]}
  ];

  /* ---------- 登记表扩展字段（虚构示例，地址仅到区） ---------- */
  var EXT = {
    c01: { usage: '年采购 200 套授权', scale: SCALES[3], competitor: '某云厂商 A', network: '董事长拍板 → CIO 把关 → 信息中心周工为技术对接人 → 集团采购部走流程。周工是内部支持者。', visitedHQ: '是', referral: '是', care: '每季度一次现场拜访，技术与业务双线沟通。', gift: '季度水果 + 中秋礼盒，年度约 0.8 万', visits: 9, planOut: '是', budget: '是', oppCount: 2, followingProject: '数字化底座一期、集团门户升级', history: '一期数据中台（某国产数据库品牌）', systems: 'SAP、用友', a25: 168, a26: 286, address: '杭州市余杭区文一西路（详细门牌待补充）', decision: '技术把关', blood: 5, age: 41, personality: '谨慎、重细节', hobby: '马拉松、手冲咖啡', relation: '认识 3 年，多次总部接待，可直接约到 CIO' },
    c02: { usage: '月均 1.2 万件精密件', scale: SCALES[2], competitor: '本地集成商 B', network: '生产副总决策，设备部执行，集团财务复核预算。', visitedHQ: '是', referral: '否', care: '交付期驻场配合，问题 2 小时内响应。', gift: '年度水果卡 2 张', visits: 12, planOut: '是', budget: '是', oppCount: 1, followingProject: '产线数字化二期', history: '产线数字化一期（自有品牌）', systems: '金蝶', a25: 192, a26: 320, address: '苏州市吴中区木渎镇（详细门牌待补充）' },
    c03: { usage: '年用量约 800 台', scale: SCALES[1], competitor: '外地厂商 C（价格低）', network: '采购主管为入口，技术负责人尚未接触，预算需集团审批。', visitedHQ: '否', referral: '否', care: '电话为主，尚未建立深度信任。', gift: '暂无', visits: 3, planOut: '是', budget: '否', oppCount: 1, followingProject: '澜图新能源选型试点', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '宁波市北仑区（详细门牌待补充）', decision: '流程执行', blood: 2, age: 33, personality: '直接、讲效率', hobby: '篮球', relation: '认识 2 个月，仅限采购流程沟通' },
    c04: { usage: '待确认', scale: SCALES[1], competitor: '暂无明确竞品', network: '仅联系到总经理，尚未摸清技术负责人口径。', visitedHQ: '否', referral: '否', care: '首次电话后加了微信，回复较慢。', gift: '暂无', visits: 1, planOut: '否', budget: '否', oppCount: 1, followingProject: '—', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '上海市徐汇区（详细门牌待补充）', decision: '最终决策', blood: 1, age: 45, personality: '强势、抓大放小', hobby: '高尔夫', relation: '仅一次电话沟通' },
    c05: { usage: '年用量约 300 台', scale: SCALES[0], competitor: '本地小厂 D', network: '项目经理使用方，采购无预算权限。', visitedHQ: '否', referral: '否', care: '已停止维护。', gift: '暂无', visits: 2, planOut: '是', budget: '否', oppCount: 0, followingProject: '—', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '无锡市新吴区（详细门牌待补充）', lostReason: '预算低于成本线，价格原因本期放弃', decision: '技术把关', blood: 2, age: 37, personality: '温和、讲道理', hobby: '钓鱼', relation: '关系尚可，但预算受限' },
    c06: { usage: '年采购 60 套检测模块', scale: SCALES[1], competitor: '高校背景厂商 E', network: '研发经理主导技术评审，院领导最终签字。', visitedHQ: '是', referral: '是', care: '技术交流会常邀，反馈积极。', gift: '春节茶礼', visits: 6, planOut: '是', budget: '是', oppCount: 2, followingProject: '检测数据平台立项', history: '检测模块试用（自有品牌）', systems: '自研 LIMS', a25: 96, a26: 96, address: '合肥市蜀山区（详细门牌待补充）' },
    c07: { usage: '月均 2000 单', scale: SCALES[1], competitor: 'SaaS 轻量厂商 F', network: '信息部主管为唯一联系人，尚未上行。', visitedHQ: '否', referral: '否', care: '微信沟通为主，频次低。', gift: '暂无', visits: 2, planOut: '否', budget: '否', oppCount: 1, followingProject: '港联轻量版试点', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '广州市南沙区（详细门牌待补充）', decision: '技术把关', blood: 2, age: 31, personality: '理性、看数据', hobby: '骑行', relation: '认识 1 个月' },
    c08: { usage: '日均 3 万单', scale: SCALES[2], competitor: '头部 SaaS 厂商 G', network: '运营总监拍板，采购走三家比价，CEO 只在超预算时介入。', visitedHQ: '是', referral: '是', care: '月度复盘会 + 季度高层拜访。', gift: '中秋礼盒 + 年度水果卡', visits: 11, planOut: '是', budget: '是', oppCount: 3, followingProject: '供应商协同平台', history: '协同模块试点（自有品牌）', systems: '自研中台', a25: 340, a26: 340, address: '深圳市南山区前海（详细门牌待补充）' },
    c09: { usage: '年用量约 50 万台整机', scale: SCALES[3], competitor: '厂内自研', network: '厂长决策，设备科执行，集团层面仅备案。', visitedHQ: '是', referral: '否', care: '维保响应及时，厂长认可。', gift: '年度水果礼盒', visits: 8, planOut: '是', budget: '是', oppCount: 1, followingProject: '年度维保续签', history: '年度维保服务（自有品牌）', systems: '—', a25: 168, a26: 168, address: '东莞市长安镇（详细门牌待补充）' },
    c10: { usage: '待确认', scale: SCALES[1], competitor: '未知', network: '仅市场经理一个入口，两次未接通。', visitedHQ: '否', referral: '否', care: '长期未触达。', gift: '暂无', visits: 0, planOut: '否', budget: '否', oppCount: 0, followingProject: '—', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '厦门市思明区（详细门牌待补充）', decision: '信息提供', blood: 1, age: 29, personality: '客气、不表态', hobby: '旅行', relation: '尚未建立有效联系' },
    c11: { usage: '年采购 40 套设计协同', scale: SCALES[1], competitor: '设计院内购系统', network: '所长支持，院务会集体评标，财务关注分期付款。', visitedHQ: '否', referral: '是', care: '方案沟通密集，评审前每周跟进。', gift: '端午礼盒', visits: 7, planOut: '是', budget: '否', oppCount: 2, followingProject: '协同设计平台', history: '无历史成交', systems: '—', a25: 128, a26: 128, address: '南京市鼓楼区（详细门牌待补充）' },
    c12: { usage: '年用量约 120 台', scale: SCALES[0], competitor: '本地贸易商 H', network: '设备主管推荐，老板拍板，流程简单。', visitedHQ: '否', referral: '否', care: '微信报价为主，决策快。', gift: '暂无', visits: 4, planOut: '否', budget: '是', oppCount: 1, followingProject: '标准化设备采购', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '常州市武进区（详细门牌待补充）', decision: '关键影响', blood: 3, age: 44, personality: '爽快、看价格', hobby: '打牌', relation: '认识半年，可直呼其名' },
    c13: { usage: '覆盖园区 320 家企业', scale: SCALES[2], competitor: '运营商系集成商 I', network: '运营主任为对接人，管委会分管领导为决策人，招标代理机构执行。', visitedHQ: '是', referral: '是', care: '陪标经验已建立信任，节前拜访领导。', gift: '中秋礼盒 + 年度水果', visits: 10, planOut: '是', budget: '是', oppCount: 2, followingProject: '智慧运营平台投标', history: '园区一卡通（合作品牌）', systems: '政务云', a25: 460, a26: 460, address: '成都市天府新区（详细门牌待补充）' },
    c14: { usage: '待确认', scale: SCALES[2], competitor: '未知', network: '项目办经理提供技改计划，尚未见到分管领导。', visitedHQ: '否', referral: '否', care: '首次调研后发送资料。', gift: '暂无', visits: 2, planOut: '否', budget: '否', oppCount: 1, followingProject: '技改系统升级', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '武汉市江夏区（详细门牌待补充）', decision: '流程执行', blood: 2, age: 39, personality: '稳重、讲流程', hobby: '书法', relation: '认识 2 周，属新联系人' },
    c15: { usage: '年用量约 5000 账号', scale: SCALES[1], competitor: '教育垂直厂商 J', network: '运营负责人对接，预算由集团统一冻结。', visitedHQ: '否', referral: '否', care: '已暂停。', gift: '暂无', visits: 3, planOut: '是', budget: '否', oppCount: 0, followingProject: '—', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '长沙市岳麓区（详细门牌待补充）', lostReason: '内部预算冻结，需求变更，本期不推进' },
    c16: { usage: '月均 8 万件食品', scale: SCALES[1], competitor: '食品行业专用厂商 K', network: '供应链经理主导，质量部会签，总经理知情。', visitedHQ: '是', referral: '是', care: '回访稳定，愿意做行业案例。', gift: '海鲜礼盒（客户回赠）', visits: 7, planOut: '是', budget: '是', oppCount: 1, followingProject: '追溯模块增购', history: '供应链追溯项目（自有品牌）', systems: '用友 U8', a25: 98, a26: 98, address: '青岛市黄岛区（详细门牌待补充）' },
    c17: { usage: '年调度约 6 万车次', scale: SCALES[1], competitor: '两家本地供应商比价', network: '商务经理比价，总经理最终定标。', visitedHQ: '否', referral: '否', care: '比价阶段，靠服务承诺差异化。', gift: '暂无', visits: 4, planOut: '是', budget: '是', oppCount: 1, followingProject: '供应链调度系统', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '济南市历下区（详细门牌待补充）', decision: '流程执行', blood: 3, age: 36, personality: '精算、爱比较', hobby: '足球', relation: '认识 2 个月，沟通频繁' },
    c18: { usage: '样机 2 台试用中', scale: SCALES[2], competitor: '进口品牌 L', network: '副总推动，质检部试用，集团技术中心复核。', visitedHQ: '是', referral: '否', care: '试用期每周回访，问题当日闭环。', gift: '中秋礼盒', visits: 6, planOut: '是', budget: '否', oppCount: 2, followingProject: '质检数据试点', history: '样机试用（自有品牌）', systems: '—', a25: 0, a26: 120, address: '天津市滨海新区（详细门牌待补充）' },
    c19: { usage: '年服务 300+ 项目', scale: SCALES[1], competitor: '国际咨询体系 M', network: '合伙人为决策人，项目经理为日常对接，合作进入第三年。', visitedHQ: '是', referral: '是', care: '年度复盘会 + 高层互访。', gift: '年度水果卡', visits: 14, planOut: '是', budget: '是', oppCount: 2, followingProject: '知识管理升级续约', history: '知识管理系统（自有品牌）', systems: '飞书', a25: 220, a26: 220, address: '北京市朝阳区（详细门牌待补充）' },
    c20: { usage: '待确认', scale: SCALES[0], competitor: '暂无明确竞品', network: '客户总监为入口，尚未接触决策层。', visitedHQ: '否', referral: '否', care: '新线索，电话两次。', gift: '暂无', visits: 1, planOut: '否', budget: '否', oppCount: 1, followingProject: '—', history: '无历史成交', systems: '—', a25: 0, a26: 0, address: '杭州市西湖区（详细门牌待补充）', decision: '关键影响', blood: 2, age: 30, personality: '外向、追热点', hobby: '摄影', relation: '认识 1 周' }
  };

  var SURNAME = ['王', '李', '张', '刘', '杨', '黄', '吴', '徐', '孙', '马', '朱', '胡', '郭', '何', '高', '林', '罗', '郑', '梁', '宋'];
  var SECOND_ROLE = [
    { t: '采购', d: '流程执行' },
    { t: '商务', d: '流程执行' },
    { t: '技术', d: '关键影响' },
    { t: '总经理', d: '最终决策' },
    { t: '副总经理', d: '关键影响' },
    { t: '项目经理', d: '技术把关' }
  ];

  /* 行业 / 职位按字典归一，渠道角色按客户性质指定 */
  var INDUSTRY_MAP = {
    '工业软件': '科技互联网', '高端制造': '制造业', '新能源': '能源电力', '信息服务': '科技互联网',
    '环保工程': '其他', '仪器仪表': '制造业', '物流仓储': '交通物流', '供应链科技': '科技互联网',
    '电子制造': '制造业', '文旅运营': '文旅游乐', '建筑设计': '设计院', '机电设备': '制造业',
    '园区运营': '园区运营', '装备制造': '制造业', '教育科技': '教育', '食品加工': '制造业',
    '供应链管理': '交通物流', '新材料': '制造业', '管理咨询': '其他', '营销服务': '科技互联网'
  };
  var TITLE_MAP = {
    '信息化负责人': '技术', '生产副总': '副总经理', '采购主管': '采购', '总经理': '总经理',
    '项目经理': '项目经理', '研发经理': '技术', '信息部主管': '技术', '运营总监': '副总经理',
    '厂长': '总经理', '市场经理': '商务', '所长': '总经理', '设备主管': '采购', '运营主任': '项目经理',
    '项目办经理': '项目经理', '运营负责人': '副总经理', '供应链经理': '采购', '商务经理': '商务',
    '副总经理': '副总经理', '合伙人': '老板', '客户总监': '商务'
  };
  var ROLE_MAP = {
    c05: '弱电工程商', c11: '设计院', c12: '弱电工程商', c14: '总承包商',
    c19: '咨询造价', c20: '核心成交客户', c10: '监理单位'
  };

  customers.forEach(function (c, i) {
    var e = EXT[c.id] || {};
    var role = SECOND_ROLE[i % SECOND_ROLE.length];
    c.industry = INDUSTRY_MAP[c.industry] || c.industry;
    c.title = TITLE_MAP[c.title] || '技术';
    c.role = ROLE_MAP[c.id] || '甲方';
    c.usage = e.usage || '待确认';
    c.scale = e.scale || SCALES[i % 4];
    c.competitor = e.competitor || '暂无明确竞品';
    c.network = e.network || '尚未梳理完整决策链';
    c.visitedHQ = e.visitedHQ || '否';
    c.referral = e.referral || '否';
    c.care = e.care || '暂无系统化客情动作';
    c.gift = e.gift || '暂无';
    c.visits = e.visits == null ? 0 : e.visits;
    c.planOut = e.planOut || '否';
    c.budget = e.budget || '否';
    c.oppCount = e.oppCount == null ? 0 : e.oppCount;
    c.followingProject = e.followingProject || '—';
    c.history = e.history || '无历史成交';
    c.systems = e.systems || '—';
    c.amount25 = e.a25 == null ? 0 : e.a25;
    c.amount26 = e.a26 == null ? 0 : e.a26;
    c.address = e.address || (c.region + '（详细门牌待补充）');
    c.lostReason = e.lostReason || (c.status === '已流失' ? '预算或价格原因，本期不推进' : '—');
    c.contacts = [{
      name: c.contact, title: c.title, phone: c.phone,
      decision: e.decision || '技术把关',
      blood: e.blood == null ? 3 : e.blood,
      age: e.age || (34 + (i * 3) % 18),
      personality: e.personality || '务实、重细节',
      hobby: e.hobby || '喝茶、行业交流',
      relation: e.relation || '多次对接，沟通顺畅'
    }, {
      name: SURNAME[(i * 7 + 3) % SURNAME.length] + role.t.slice(0, 2),
      title: role.t,
      phone: '1' + (30 + i % 9) + '****' + String(1000 + i * 37).slice(-4),
      decision: role.d,
      blood: 2 + i % 3,
      age: 40 + i % 12,
      personality: '直接、看结果',
      hobby: '自驾、羽毛球',
      relation: '经主联系人引荐，信任建立中'
    }];
  });

  /* ---------- 跟进记录 ---------- */
  var follows = [
    { id: 'f01', customerId: 'c01', type: '拜访', by: 'u3', at: day(-2), content: '现场拜访信息中心，确认一期范围与预算口径，技术侧无异议。', next: '整理需求清单并同步实施方案', nextAt: day(1) },
    { id: 'f02', customerId: 'c01', type: '电话', by: 'u3', at: day(-9), content: '与周工电话沟通，客户希望本月内完成方案确认。', next: '准备同行业案例', nextAt: day(-5) },
    { id: 'f03', customerId: 'c01', type: '微信', by: 'u3', at: day(-18), content: '发送公司介绍及产品手册，客户已阅读。', next: '约现场拜访', nextAt: day(-12) },
    { id: 'f04', customerId: 'c02', type: '拜访', by: 'u2', at: day(-9), content: '回访一期使用情况，生产副总反馈稳定，二期改造预算已列入明年规划。', next: '12 月提交二期可研建议', nextAt: day(6) },
    { id: 'f05', customerId: 'c02', type: '邮件', by: 'u2', at: day(-40), content: '发送一期验收报告与运维手册。', next: '确认验收签字', nextAt: day(-32) },
    { id: 'f06', customerId: 'c03', type: '电话', by: 'u4', at: day(-5), content: '采购主管反馈预算需重新审批，交付周期是核心关注点。', next: '补充交付排期说明', nextAt: day(-2) },
    { id: 'f07', customerId: 'c04', type: '电话', by: 'u3', at: day(-13), content: '首次电话开发，对方表示正在做系统选型，留下了对接人。', next: '预约线上演示', nextAt: day(0) },
    { id: 'f08', customerId: 'c06', type: '拜访', by: 'u2', at: day(-4), content: '技术评审通过，研发经理认可接口能力，等待商务报价。', next: '提交报价并跟进审批', nextAt: day(3) },
    { id: 'f09', customerId: 'c07', type: '微信', by: 'u5', at: day(-6), content: '添加信息部主管微信，发送轻量版资料。', next: '电话确认需求边界', nextAt: day(4) },
    { id: 'f10', customerId: 'c08', type: '拜访', by: 'u5', at: day(-1), content: '第二次商务谈判，客户希望价格下浮 8%，可考虑增加服务年限换取。', next: '内部申请价格方案', nextAt: day(2) },
    { id: 'f11', customerId: 'c08', type: '电话', by: 'u5', at: day(-11), content: '确认采购流程：需三家比价，最终由运营总监拍板。', next: '准备投标材料', nextAt: day(-6) },
    { id: 'f12', customerId: 'c09', type: '电话', by: 'u6', at: day(-16), content: '提醒年度维保合同将于下月到期，客户确认续签意向。', next: '发送续签报价', nextAt: day(9) },
    { id: 'f13', customerId: 'c10', type: '电话', by: 'u5', at: day(-20), content: '两次未接通，已留言。', next: '更换联系人再触达', nextAt: day(-6) },
    { id: 'f14', customerId: 'c11', type: '邮件', by: 'u4', at: day(-3), content: '正式提交设计方案与报价，等待院务会评审。', next: '评审后跟进反馈', nextAt: day(5) },
    { id: 'f15', customerId: 'c12', type: '微信', by: 'u3', at: day(-8), content: '发送标准化产品单页，客户关注备件供应。', next: '确认备件清单', nextAt: day(7) },
    { id: 'f16', customerId: 'c13', type: '拜访', by: 'u6', at: day(-2), content: '陪同代理机构完成报名，资质材料已提交。', next: '准备投标答疑', nextAt: day(1) },
    { id: 'f17', customerId: 'c13', type: '电话', by: 'u6', at: day(-14), content: '确认招标时间节点与评分权重，技术分占比 60%。', next: '组织技术方案内部评审', nextAt: day(-8) },
    { id: 'f18', customerId: 'c14', type: '电话', by: 'u2', at: day(-7), content: '项目办经理介绍了明年技改计划，存在系统升级需求。', next: '约现场需求调研', nextAt: day(2) },
    { id: 'f19', customerId: 'c16', type: '拜访', by: 'u3', at: day(-12), content: '回访使用情况，供应链经理愿意作为行业案例。', next: '整理案例素材', nextAt: day(12) },
    { id: 'f20', customerId: 'c17', type: '电话', by: 'u4', at: day(-9), content: '客户正在与两家供应商比价，对价格敏感。', next: '提交服务承诺清单', nextAt: day(-3) },
    { id: 'f21', customerId: 'c18', type: '拜访', by: 'u6', at: day(-4), content: '样机试用第二周，副总反馈稳定性符合预期。', next: '推动试用报告签字', nextAt: day(8) },
    { id: 'f22', customerId: 'c19', type: '会议', by: 'u2', at: day(-18), content: '年度合作复盘会，确认续约框架与新增模块需求。', next: '起草续约方案', nextAt: day(15) },
    { id: 'f23', customerId: 'c20', type: '电话', by: 'u4', at: day(-2), content: '初次沟通，客户关注投放效率与效果归因。', next: '发送行业解决方案', nextAt: day(0) },
    { id: 'f24', customerId: 'c05', type: '电话', by: 'u4', at: day(-88), content: '客户明确预算不足，本期不推进。', next: null, nextAt: null }
  ];

  /* ---------- 可预见项目（商机池：尚未报备立项的预期需求） ---------- */
  var foreseeables = [
    { id: 'p01', code: 'FP-2601', name: '云枢智能二期会议系统扩容', customerId: 'c01', type: '会议', amount: 180, confidence: '高', expectStart: ym(1, 10), owner: 'u3', team: 't1', source: '存量客户复购', status: '跟进中', nextAction: '12 月底前完成二期需求确认', createdAt: day(-40), remark: '一期方案延伸，预算已初步确认。' },
    { id: 'p02', code: 'FP-2602', name: '恒锐精密二期广播扩容', customerId: 'c02', type: '广播', amount: 260, confidence: '中', expectStart: ym(2, 20), owner: 'u2', team: 't1', source: '存量客户复购', status: '跟进中', nextAction: '提交可研建议书', createdAt: day(-30), remark: '需等待客户年度预算下达。' },
    { id: 'p03', code: 'FP-2603', name: '天府数智园指挥中心二期', customerId: 'c13', type: '4K分布式', amount: 220, confidence: '高', expectStart: ym(1, 5), owner: 'u6', team: 't2', source: '中标延伸', status: '跟进中', nextAction: '招标结果确认后立项', createdAt: day(-25), remark: '与在建项目强相关。' },
    { id: 'p04', code: 'FP-2604', name: '中衡咨询视频会议升级', customerId: 'c19', type: '会议', amount: 80, confidence: '高', expectStart: ym(0, 28), owner: 'u2', team: 't1', source: '年度续约', status: '跟进中', nextAction: '续约方案内嵌升级包', createdAt: day(-19), remark: '续约时一并签约概率较高。' },
    { id: 'p05', code: 'FP-2605', name: '云链科技展厅大屏增补', customerId: 'c08', type: '大屏', amount: 140, confidence: '中', expectStart: ym(1, 15), owner: 'u5', team: 't2', source: '项目延伸', status: '跟进中', nextAction: '主合同签约后启动', createdAt: day(-15), remark: '依赖主项目签约结果。' },
    { id: 'p06', code: 'FP-2606', name: '滨海新材质检中心音响', customerId: 'c18', type: '音响', amount: 120, confidence: '中', expectStart: ym(2, 8), owner: 'u6', team: 't2', source: '样机试用', status: '跟进中', nextAction: '推动试用报告签字', createdAt: day(-12), remark: '试用结果决定是否立项。' },
    { id: 'p07', code: 'FP-2607', name: '磐石设计院报告厅灯光', customerId: 'c11', type: '灯光', amount: 60, confidence: '低', expectStart: ym(3, 12), owner: 'u4', team: 't1', source: '方案延伸', status: '跟进中', nextAction: '院务会评审后评估', createdAt: day(-9), remark: '评审结果不确定。' },
    { id: 'p08', code: 'FP-2608', name: '恒达电子年度广播维保续签', customerId: 'c09', type: '广播', amount: 45, confidence: '高', expectStart: ym(0, 30), owner: 'u6', team: 't2', source: '年度续约', status: '跟进中', nextAction: '发送续签报价', createdAt: day(-7), remark: '历史合作稳定。' },
    { id: 'p09', code: 'FP-2609', name: '长江智造培训室音视频', customerId: 'c14', type: '音视频集成', amount: 200, confidence: '低', expectStart: ym(4, 1), owner: 'u2', team: 't1', source: '新客户需求', status: '跟进中', nextAction: '现场需求调研', createdAt: day(-6), remark: '需求尚不明确。' },
    { id: 'p10', code: 'FP-2610', name: '蓝湾食品展厅大屏增补', customerId: 'c16', type: '大屏', amount: 50, confidence: '中', expectStart: ym(1, 20), owner: 'u3', team: 't1', source: '存量客户复购', status: '跟进中', nextAction: '结合案例回访推进', createdAt: day(-5), remark: '客户对展厅升级有明确诉求。' },
    { id: 'p11', code: 'FP-2611', name: '万象环保会议室改造（已放弃）', customerId: 'c05', type: '会议', amount: 70, confidence: '低', expectStart: ym(-1, 10), owner: 'u4', team: 't1', source: '存量客户复购', status: '已放弃', nextAction: null, createdAt: day(-70), remark: '客户预算冻结。' },
    { id: 'p12', code: 'FP-2612', name: '级联数据选型试点', customerId: 'c04', type: '会议', amount: 35, confidence: '中', expectStart: ym(1, 25), owner: 'u3', team: 't1', source: '新客户需求', status: '跟进中', nextAction: '线上演示后确认试点范围', createdAt: day(-4), remark: '试点通过可放大。' }
  ];

  /* ---------- 正式项目（项目报备综合管理表口径） ---------- */
  var projects = [
    { id: 'j01', code: 'PJ-2601', name: '云枢智能总部会议室音视频改造', customerId: 'c01', category: 'C', type: '会议', amount: 286, probability: 60, address: '杭州市余杭区（详细地址待补充）', bidAt: day(35), reportAt: day(-40), renewAt: day(-10), dealAt: null, lastContact: day(-4), owner: 'u3', team: 't1', from: null, remark: '3 间会议室，4K 分布式方案待院方评审。', logs: [
      { at: day(-4), by: 'u3', content: '现场勘察 3 间会议室，确认 4K 分布式方案与预算口径。' },
      { at: day(-18), by: 'u3', content: '提交初版方案，客户要求补充与现有中控的对接说明。' }
    ]},
    { id: 'j02', code: 'PJ-2602', name: '恒锐精密厂区广播系统', customerId: 'c02', category: 'B', type: '广播', amount: 320, probability: 100, address: '苏州市吴中区（详细地址待补充）', bidAt: day(-150), reportAt: day(-180), renewAt: day(-140), dealAt: day(-120), lastContact: day(-9), owner: 'u2', team: 't1', from: null, remark: '已成交，进入交付排期。', logs: [
      { at: day(-9), by: 'u2', content: '确认交付排期，客户要求月底前完成厂区一期布线。' }
    ]},
    { id: 'j03', code: 'PJ-2603', name: '云链科技多功能会议厅', customerId: 'c08', category: 'C', type: '会议', amount: 340, probability: 80, address: '深圳市南山区前海（详细地址待补充）', bidAt: day(18), reportAt: day(-70), renewAt: day(-20), dealAt: null, lastContact: day(-1), owner: 'u5', team: 't2', from: null, remark: '价格条款谈判中，争取服务年限置换。', logs: [
      { at: day(-1), by: 'u5', content: '第二次商务谈判，客户希望价格下浮 8%，可用延长服务年限置换。' },
      { at: day(-11), by: 'u5', content: '确认采购流程：需三家比价，最终由运营总监拍板。' }
    ]},
    { id: 'j04', code: 'PJ-2604', name: '天府数智园指挥中心 4K 分布式', customerId: 'c13', category: 'C', type: '4K分布式', amount: 460, probability: 50, address: '成都市天府新区（详细地址待补充）', bidAt: day(42), reportAt: day(-90), renewAt: day(-30), dealAt: null, lastContact: day(-2), owner: 'u6', team: 't2', from: null, remark: '已递交投标文件，等待开标。', logs: [
      { at: day(-2), by: 'u6', content: '陪同代理机构完成报名，资质材料已提交。' }
    ]},
    { id: 'j05', code: 'PJ-2605', name: '中科智测会议室录播系统', customerId: 'c06', category: 'D', type: '录播', amount: 96, probability: 30, address: '合肥市蜀山区（详细地址待补充）', bidAt: day(55), reportAt: day(-20), renewAt: null, dealAt: null, lastContact: day(-16), owner: 'u2', team: 't1', from: null, remark: '技术评审通过，待商务报价。' },
    { id: 'j06', code: 'PJ-2606', name: '中衡咨询培训室音响改造', customerId: 'c19', category: 'B', type: '音响', amount: 220, probability: 95, address: '北京市朝阳区（详细地址待补充）', bidAt: day(-30), reportAt: day(-45), renewAt: null, dealAt: day(-5), lastContact: day(-3), owner: 'u2', team: 't1', from: null, remark: '合同条款已确认，走用印流程。' },
    { id: 'j07', code: 'PJ-2607', name: '恒达电子厂区广播维保', customerId: 'c09', category: 'A', type: '广播', amount: 68, probability: 100, address: '东莞市长安镇（详细地址待补充）', bidAt: day(-300), reportAt: day(-320), renewAt: null, dealAt: day(-150), lastContact: day(-16), owner: 'u6', team: 't2', from: null, remark: '年度服务已结单，可续签维保。' },
    { id: 'j08', code: 'PJ-2608', name: '蓝湾食品展厅音视频集成', customerId: 'c16', category: 'A', type: '音视频集成', amount: 98, probability: 100, address: '青岛市黄岛区（详细地址待补充）', bidAt: day(-280), reportAt: day(-280), renewAt: null, dealAt: day(-60), lastContact: day(-12), owner: 'u3', team: 't1', from: null, remark: '已结单，可作为行业案例。' },
    { id: 'j09', code: 'PJ-2609', name: '磐石设计院会议室升级', customerId: 'c11', category: 'D', type: '会议', amount: 128, probability: 45, address: '南京市鼓楼区（详细地址待补充）', bidAt: day(48), reportAt: day(-40), renewAt: null, dealAt: null, lastContact: day(-3), owner: 'u4', team: 't1', from: null, remark: '方案评审中。' },
    { id: 'j10', code: 'PJ-2610', name: '滨海新材报告厅灯光音响', customerId: 'c18', category: 'E', type: '灯光', amount: 120, probability: 35, address: '天津市滨海新区（详细地址待补充）', bidAt: day(70), reportAt: day(-15), renewAt: null, dealAt: null, lastContact: day(-25), owner: 'u6', team: 't2', from: null, remark: '样机试用阶段，需按 3 周频次跟进。' },
    { id: 'j11', code: 'PJ-2611', name: '星火教育录播教室（输单）', customerId: 'c15', category: 'F', type: '录播', amount: 150, probability: 0, address: '长沙市岳麓区（详细地址待补充）', bidAt: day(-30), reportAt: day(-140), renewAt: null, dealAt: null, lastContact: day(-120), owner: 'u5', team: 't2', from: null, remark: '客户预算冻结，本期输单。' },
    { id: 'j12', code: 'PJ-2612', name: '恒锐精密二期广播扩容', customerId: 'c02', category: 'D', type: '广播', amount: 260, probability: 40, address: '苏州市吴中区（详细地址待补充）', bidAt: day(80), reportAt: day(-8), renewAt: null, dealAt: null, lastContact: day(-6), owner: 'u2', team: 't1', from: 'p02', remark: '由可预见项目 FP-2602 转入，先行预研。' }
  ];

  projects.forEach(function (p) {
    if (!p.logs) p.logs = [{ at: p.lastContact || p.reportAt || day(-10), by: p.owner, content: p.remark || '常规沟通，暂无新增结论。' }];
  });


  /* ---------- 权限模型 ---------- */
  var ACTIONS = [
    { g: '客户管理', items: [
      { k: 'customer.view', n: '查看客户' },
      { k: 'customer.create', n: '新建客户' },
      { k: 'customer.edit', n: '编辑客户' },
      { k: 'customer.transfer', n: '转移负责人' },
      { k: 'customer.export', n: '导出客户' },
      { k: 'customer.delete', n: '删除客户' },
      { k: 'follow.create', n: '写跟进记录' }
    ]},
    { g: '项目管理', items: [
      { k: 'project.view', n: '查看项目' },
      { k: 'project.create', n: '新建项目' },
      { k: 'project.edit', n: '编辑项目' },
      { k: 'project.stage', n: '更新项目类别' },
      { k: 'project.delete', n: '删除项目' },
      { k: 'foresight.create', n: '新建可预见项目' },
      { k: 'foresight.edit', n: '编辑可预见项目' },
      { k: 'foresight.convert', n: '转为正式项目' }
    ]},
    { g: '系统设置', items: [
      { k: 'menu.setting', n: '进入系统设置' },
      { k: 'setting.role.edit', n: '编辑角色权限' },
      { k: 'user.view', n: '查看账号与团队' },
      { k: 'user.edit', n: '调整账号角色' }
    ]}
  ];

  var MENUS = [
    { k: 'menu.dashboard', n: '首页驾驶舱', route: '#/dashboard' },
    { k: 'menu.customer', n: '客户管理', route: '#/customers' },
    { k: 'menu.project', n: '项目管理 · 项目', route: '#/projects' },
    { k: 'menu.foresight', n: '项目管理 · 可预见项目', route: '#/foreseeables' }
  ];

  var ROLES = [
    { id: 'admin', name: '设置权限', alias: '系统管理员', scope: 'all', desc: '全量数据可见，负责账号、角色与权限配置，可删除数据。' },
    { id: 'manager', name: '管理权限', alias: '团队管理者', scope: 'team', desc: '可见本团队数据，可新建/编辑/转移客户与项目，不能进入系统设置。' },
    { id: 'sales', name: '销售权限', alias: '销售顾问', scope: 'self', desc: '仅可见本人负责的客户与项目，可写跟进、建项目，不能转移或删除。' }
  ];

  function allTrue(except) {
    var deny = except || [];
    var o = {};
    ACTIONS.forEach(function (g) { g.items.forEach(function (i) { o[i.k] = deny.indexOf(i.k) === -1; }); });
    MENUS.forEach(function (m) { o[m.k] = deny.indexOf(m.k) === -1; });
    return o;
  }

  var defaultMatrix = {
    admin: { scope: 'all', perms: allTrue([]) },
    manager: {
      scope: 'team',
      perms: allTrue(['customer.delete', 'project.delete', 'menu.setting', 'setting.role.edit', 'user.edit'])
    },
    sales: {
      scope: 'self',
      perms: allTrue(['customer.transfer', 'customer.export', 'customer.delete', 'project.delete', 'menu.setting', 'setting.role.edit', 'user.view', 'user.edit'])
    }
  };

  var seed = {
    teams: teams,
    users: users,
    customers: customers,
    follows: follows,
    foreseeables: foreseeables,
    projects: projects,
    roleMatrix: defaultMatrix
  };

  window.DB = {
    STORE_KEY: STORE_KEY,
    ACTIONS: ACTIONS,
    MENUS: MENUS,
    ROLES: ROLES,
    DEFAULT_MATRIX: JSON.parse(JSON.stringify(defaultMatrix)),
    CATEGORIES: PROJECT_CATEGORIES,
    CAT_KEYS: ['A', 'B', 'C', 'D', 'E', 'F'],
    PROJECT_TYPES: PROJECT_TYPES,
    CLIENT_ROLES: CLIENT_ROLES,
    CONTACT_TITLES: CONTACT_TITLES,
    INDUSTRIES: INDUSTRIES,
    CONFIDENCE: ['高', '中', '低'],
    SOURCES: SOURCES,
    CUSTOMER_GROUPS: CUSTOMER_GROUPS,
    CONTACT_FIELDS: CONTACT_FIELDS,
    BLOOD: BLOOD,
    DECISIONS: DECISIONS,
    SCALES: SCALES,
    data: null,

    init: function () {
      var raw = null;
      try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.customers && parsed.projects) {
            this.data = parsed;
            return this.data;
          }
        } catch (e) { /* 数据损坏则回落到种子数据 */ }
      }
      this.data = JSON.parse(JSON.stringify(seed));
      this.save();
      return this.data;
    },

    save: function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); } catch (e) { /* 隐私模式下忽略 */ }
    },

    reset: function () {
      this.data = JSON.parse(JSON.stringify(seed));
      this.save();
    },

    uid: function (prefix) {
      return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    },

    user: function (id) {
      return this.data.users.filter(function (u) { return u.id === id; })[0] || { id: id, name: '未知', role: 'sales', team: '' };
    },

    team: function (id) {
      return this.data.teams.filter(function (t) { return t.id === id; })[0] || { id: id, name: '—' };
    },

    customer: function (id) {
      return this.data.customers.filter(function (c) { return c.id === id; })[0] || null;
    },

    primary: function (c) {
      return (c && c.contacts && c.contacts[0]) || { name: (c && c.contact) || '', title: (c && c.title) || '', phone: (c && c.phone) || '', decision: '—', blood: 3 };
    },

    bloodText: function (v) {
      var n = Number(v) || 0;
      return n ? n + ' · ' + (BLOOD[n - 1] || '') : '—';
    },

    cat: function (k) {
      return PROJECT_CATEGORIES.filter(function (c) { return c.k === k; })[0] ||
        { k: k, n: k, tone: '', desc: '', freq: null };
    },

    /* 沟通频次校验：类别决定跟进节奏，超期在列表与驾驶舱预警 */
    comm: function (p) {
      var meta = this.cat(p.category);
      if (meta.freq == null) return { days: null, need: null, level: 'none' };
      var days = null;
      if (p.lastContact) {
        var a = new Date(p.lastContact + 'T00:00:00'), b = new Date();
        b.setHours(0, 0, 0, 0);
        days = Math.round((b - a) / 86400000);
      }
      var level = days == null ? 'none' : (days > meta.freq ? 'over' : (days > meta.freq - 3 ? 'due' : 'ok'));
      return { days: days, need: meta.freq, level: level };
    },

    project: function (id) {
      return this.data.projects.filter(function (p) { return p.id === id; })[0] || null;
    },

    foresight: function (id) {
      return this.data.foreseeables.filter(function (p) { return p.id === id; })[0] || null;
    }
  };
})();

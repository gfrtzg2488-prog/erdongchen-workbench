/* ============================================================
   启程 CRM · 数据层
   全部为虚构示例数据；手机号脱敏；金额单位：万元
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'qicheng.crm.v3';

  /* ---------------- 日期工具 ---------------- */
  function day(off) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + off);
    return d.toISOString().slice(0, 10);
  }
  function diffDays(d) {
    if (!d) return null;
    var t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((t - new Date(d + 'T00:00:00')) / 86400000);
  }

  /* ---------------- 字典 ---------------- */
  // 客户类型：渠道角色（对齐项目报备表「客户信息·类型」）
  var ROLES = ['甲方', '设计院', '监理单位', '咨询造价', '总承包商', '弱电工程商', '核心成交客户'];
  var TIERS = ['A', 'B', 'C'];
  var SCALES = ['1-50 人', '51-200 人', '201-500 人', '501-1000 人', '1000 人以上'];
  var INDUSTRIES = ['政府机关', '教育', '医疗', '制造业', '园区运营', '地产建筑', '交通物流', '能源电力', '文旅游乐', '酒店餐饮', '商业零售', '金融', '广电传媒', '科技互联网', '弱电工程', '设计院', '其他'];
  var TITLES = ['老板', '老板娘', '总经理', '副总经理', '商务', '采购', '设计', '技术', '项目经理'];
  var DECISIONS = ['决策人', '影响人', '使用人', '把关人'];
  var BLOOD = ['1 陌生', '2 认识', '3 熟络', '4 信任', '5 铁杆'];
  var YESNO = ['是', '否'];
  var STATUS = ['跟进中', '已成交', '潜在', '公海', '已流失'];
  var APPROVAL = ['已通过', '待审批', '已驳回'];
  var SOURCES = ['转介绍', '展会', '官网线索', '电话开发', '客户推荐', '招标平台', '老客户复购'];

  // 项目类别 A–F（口径：A 结单 / B 成交 / C 重点 / D 潜在 / E 一般 / F 输单）
  var CATS = [
    { k: 'A', n: '结单', desc: '合同已执行完毕，进入结单', freq: 7, tone: 'g' },
    { k: 'B', n: '成交', desc: '已中标/已成交，待交付执行', freq: 7, tone: 'b' },
    { k: 'C', n: '重点', desc: '重点项目，方案与商务推进中', freq: 7, tone: 'y' },
    { k: 'D', n: '潜在', desc: '需求明确，待立项报备', freq: 14, tone: 'gray' },
    { k: 'E', n: '一般', desc: '普通新增，持续培育', freq: 21, tone: 'gray' },
    { k: 'F', n: '输单', desc: '已丢单或主动放弃', freq: null, tone: 'r' }
  ];
  var PTYPES = ['广播', '会议', '广播+会议', '音响', '录播', '4K分布式', '灯光', '大屏', '音视频集成'];

  /* ---------------- 团队 / 账号 ---------------- */
  var teams = [
    { id: 't0', name: '总部', leader: 'u1' },
    { id: 't1', name: '华东一组', leader: 'u2' },
    { id: 't2', name: '华南组', leader: 'u6' }
  ];
  var users = [
    { id: 'u1', name: '陈立', role: 'admin', team: 't0', title: '运营负责人', account: 'chenli' },
    { id: 'u2', name: '王敏', role: 'manager', team: 't1', title: '华东一组组长', account: 'wangmin' },
    { id: 'u3', name: '李强', role: 'sales', team: 't1', title: '销售顾问', account: 'liqiang' },
    { id: 'u4', name: '赵蕾', role: 'sales', team: 't1', title: '销售顾问', account: 'zhaolei' },
    { id: 'u5', name: '周洋', role: 'sales', team: 't2', title: '销售顾问', account: 'zhouyang' },
    { id: 'u6', name: '孙浩', role: 'manager', team: 't2', title: '华南组组长', account: 'sunhao' }
  ];

  /* ---------------- 客户（31 列登记表） ---------------- */
  // c(n): n 姓名 p 电话 t 职位 d 决定权 a 年龄 s 性格 h 喜好 r 关系 b 血浓
  function ct(n, p, t, d, a, s, h, r, b) {
    return { n: n, p: p, t: t, d: d, a: a, s: s, h: h, r: r, b: b };
  }
  var customers = [
    {
      id: 'c01', name: '杭州云枢智能科技有限公司', short: '云枢智能', usage: '年采购约 120 套', scale: '201-500 人',
      competitor: 'A 品牌（在用）/ B 品牌（比价）', network: '信息中心—采购部—集团副总三级链路', cameToHQ: '是',
      contacts: [ct('周建国', '138****2043', '技术', '把关人', 41, '严谨、重数据', '喝茶、看技术白皮书', '技术口主要对接人', 4),
        ct('沈慧', '139****7781', '采购', '影响人', 35, '直接、讲效率', '周末爬山', '商务与合同窗口', 3)],
      blood: 4, phone: '138****2043', title: '技术', role: '甲方', decision: '决策人', age: 41,
      personality: '严谨、重数据', hobby: '喝茶', relation: '技术口主要对接人',
      planOut: '是', budget: '是', oppCount: 2, gift: '中秋礼盒 + 年度茶礼，约 0.6 万', care: '每季度技术沙龙邀约，年度答谢会',
      visits: 6, referral: '是', followingProject: '云枢智能会议系统升级', history: '2024 年会议终端 80 台（B 品牌）',
      systems: '会议预约系统 / 中控', amount25: 286, amount26: 0, address: '杭州市滨江区江南大道',
      lostReason: '', tier: 'A', industry: '科技互联网', source: '转介绍', owner: 'u3', team: 't1',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: ['u2'],
      createdAt: day(-210), lastFollow: day(-2), nextFollow: day(1), remark: '集团级升级项目，决策链长，预算已确认。'
    },
    {
      id: 'c02', name: '苏州恒锐精密制造有限公司', short: '恒锐精密', usage: '车间 6 条线，年耗材约 300 套', scale: '501-1000 人',
      competitor: 'C 品牌（原供应商）', network: '生产副总—设备科—采购', cameToHQ: '是',
      contacts: [ct('刘振', '139****7712', '副总经理', '决策人', 48, '务实、看交付', '钓鱼', '一期项目拍板人', 5),
        ct('钱工', '137****3320', '技术', '把关人', 36, '话少、认参数', '打羽毛球', '现场实施对接', 3)],
      blood: 5, phone: '139****7712', title: '副总经理', role: '核心成交客户', decision: '决策人', age: 48,
      personality: '务实、看交付', hobby: '钓鱼', relation: '一期项目拍板人',
      planOut: '是', budget: '是', oppCount: 1, gift: '春节海鲜礼盒，约 0.4 万', care: '交付节点主动汇报，节假日问候',
      visits: 9, referral: '是', followingProject: '恒锐二期车间广播改造', history: '2025 年一期广播系统 168 万',
      systems: '车间广播 / 消防联动', amount25: 168, amount26: 0, address: '苏州市吴中区木渎镇',
      lostReason: '', tier: 'A', industry: '制造业', source: '展会', owner: 'u2', team: 't1',
      status: '已成交', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-380), lastFollow: day(-9), nextFollow: day(6), remark: '一期已验收，二期预算列入明年技改。'
    },
    {
      id: 'c03', name: '宁波澜图新能源有限公司', short: '澜图新能源', usage: '新建园区 3 栋，待定', scale: '201-500 人',
      competitor: '未明确，正在选型', network: '采购主管—工程部—总经理', cameToHQ: '否',
      contacts: [ct('陈晓峰', '137****5568', '采购', '影响人', 33, '谨慎、看资质', '咖啡', '采购窗口，推进较慢', 2)],
      blood: 2, phone: '137****5568', title: '采购', role: '甲方', decision: '影响人', age: 33,
      personality: '谨慎、看资质', hobby: '咖啡', relation: '采购窗口，推进较慢',
      planOut: '否', budget: '否', oppCount: 1, gift: '暂无', care: '资料型触达，未有实质客情',
      visits: 2, referral: '否', followingProject: '澜图园区广播会议一体化', history: '无',
      systems: '待定', amount25: 0, amount26: 0, address: '宁波市北仑区春晓街道',
      lostReason: '', tier: 'B', industry: '能源电力', source: '官网线索', owner: 'u4', team: 't1',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-64), lastFollow: day(-5), nextFollow: day(-2), remark: '预算重新审批中，交付周期是核心顾虑。'
    },
    {
      id: 'c04', name: '上海级联数据服务有限公司', short: '级联数据', usage: '办公区 2 层，少量', scale: '51-200 人',
      competitor: '本地集成商', network: '总经理直连', cameToHQ: '否',
      contacts: [ct('吴敏', '136****1189', '总经理', '决策人', 44, '干脆、看性价比', '跑步', '老板直连，决策快', 3)],
      blood: 3, phone: '136****1189', title: '总经理', role: '甲方', decision: '决策人', age: 44,
      personality: '干脆、看性价比', hobby: '跑步', relation: '老板直连，决策快',
      planOut: '否', budget: '否', oppCount: 1, gift: '咖啡券，约 0.1 万', care: '微信高频互动，未拜访',
      visits: 1, referral: '否', followingProject: '级联数据小型会议室改造', history: '无',
      systems: '待定', amount25: 0, amount26: 0, address: '上海市徐汇区漕河泾',
      lostReason: '', tier: 'B', industry: '科技互联网', source: '电话开发', owner: 'u3', team: 't1',
      status: '潜在', poolAt: null, approval: '待审批', collaborators: [],
      createdAt: day(-21), lastFollow: day(-13), nextFollow: day(0), remark: '首次电话开发，正在选型，待确认负责人。'
    },
    {
      id: 'c05', name: '无锡万象环保工程有限公司', short: '万象环保', usage: '项目制，单次采购', scale: '51-200 人',
      competitor: '低价本地厂商', network: '项目经理单点', cameToHQ: '否',
      contacts: [ct('顾海涛', '135****9021', '项目经理', '影响人', 39, '价格优先', '打牌', '单点联系人，已流失', 1)],
      blood: 1, phone: '135****9021', title: '项目经理', role: '总承包商', decision: '影响人', age: 39,
      personality: '价格优先', hobby: '打牌', relation: '单点联系人，已流失',
      planOut: '否', budget: '否', oppCount: 0, gift: '无', care: '无',
      visits: 1, referral: '否', followingProject: '无', history: '无',
      systems: '无', amount25: 0, amount26: 0, address: '无锡市锡山区东亭',
      lostReason: '报价高于对手 18%，客户以最低价定标', tier: 'C', industry: '地产建筑', source: '展会', owner: 'u4', team: 't1',
      status: '已流失', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-260), lastFollow: day(-88), nextFollow: null, remark: '预算低于成本线，本期放弃。'
    },
    {
      id: 'c06', name: '合肥中科智测仪器有限公司', short: '中科智测', usage: '实验室 4 间，年约 60 套', scale: '201-500 人',
      competitor: 'D 品牌（技术对标）', network: '研发经理—采购—院长', cameToHQ: '是',
      contacts: [ct('郑鹏', '133****4476', '技术', '把关人', 37, '技术控、讲标准', '摄影', '技术评审关键人', 4),
        ct('许院长', '133****9012', '总经理', '决策人', 55, '稳健、看案例', '书法', '最终拍板', 2)],
      blood: 4, phone: '133****4476', title: '技术', role: '甲方', decision: '把关人', age: 37,
      personality: '技术控、讲标准', hobby: '摄影', relation: '技术评审关键人',
      planOut: '是', budget: '是', oppCount: 1, gift: '技术交流会伴手礼，约 0.2 万', care: '方案评审全程陪同',
      visits: 5, referral: '否', followingProject: '中科智测声学实验室录音系统', history: '2023 年测试仪器采购（非本类）',
      systems: '录播 / 声学测试', amount25: 0, amount26: 96, address: '合肥市蜀山区高新区',
      lostReason: '', tier: 'B', industry: '制造业', source: '转介绍', owner: 'u2', team: 't1',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-150), lastFollow: day(-4), nextFollow: day(3), remark: '技术评审已过，等商务流程。'
    },
    {
      id: 'c07', name: '广州南沙港联物流有限公司', short: '港联物流', usage: '仓库 3 个，需求轻量', scale: '201-500 人',
      competitor: '无明确竞品', network: '信息部主管单点', cameToHQ: '否',
      contacts: [ct('林伟', '130****6620', '技术', '影响人', 34, '随和、怕麻烦', '桌球', '信息部对接人', 2)],
      blood: 2, phone: '130****6620', title: '技术', role: '甲方', decision: '影响人', age: 34,
      personality: '随和、怕麻烦', hobby: '桌球', relation: '信息部对接人',
      planOut: '否', budget: '否', oppCount: 1, gift: '无', care: '微信资料触达',
      visits: 1, referral: '否', followingProject: '港联仓库广播点位补充', history: '无',
      systems: '待定', amount25: 0, amount26: 0, address: '广州市南沙区龙穴岛',
      lostReason: '', tier: 'C', industry: '交通物流', source: '官网线索', owner: 'u5', team: 't2',
      status: '潜在', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-11), lastFollow: day(-6), nextFollow: day(4), remark: '需求偏轻量，先建立联系。'
    },
    {
      id: 'c08', name: '深圳前海云链科技有限公司', short: '云链科技', usage: '总部大楼 12 层', scale: '501-1000 人',
      competitor: 'E 品牌（现网）', network: '运营总监—行政—采购', cameToHQ: '是',
      contacts: [ct('黄哲', '188****3307', '副总经理', '决策人', 46, '强势、压价狠', '高尔夫', '商务谈判主导', 4),
        ct('罗敏', '188****9921', '采购', '影响人', 31, '细致、走流程', '烘焙', '三家比价执行人', 3)],
      blood: 4, phone: '188****3307', title: '副总经理', role: '核心成交客户', decision: '决策人', age: 46,
      personality: '强势、压价狠', hobby: '高尔夫', relation: '商务谈判主导',
      planOut: '是', budget: '是', oppCount: 2, gift: '商务接待，约 1.2 万', care: '高层互访 + 样板点参观',
      visits: 7, referral: '是', followingProject: '云链总部音视频集成', history: '2024 年会议室改造 96 万',
      systems: '音视频集成 / 中控', amount25: 96, amount26: 240, address: '深圳市前海深港合作区',
      lostReason: '', tier: 'A', industry: '科技互联网', source: '客户推荐', owner: 'u5', team: 't2',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: ['u6'],
      createdAt: day(-98), lastFollow: day(-1), nextFollow: day(2), remark: '已进商务谈判，客户希望下浮 8%。'
    },
    {
      id: 'c09', name: '东莞恒达电子科技有限公司', short: '恒达电子', usage: '厂区 4 栋，年约 80 套', scale: '1000 人以上',
      competitor: 'F 品牌', network: '厂长—行政部', cameToHQ: '否',
      contacts: [ct('何志强', '137****8891', '总经理', '决策人', 52, '传统、看关系', '喝茶', '老客户，关系稳固', 5)],
      blood: 5, phone: '137****8891', title: '总经理', role: '核心成交客户', decision: '决策人', age: 52,
      personality: '传统、看关系', hobby: '喝茶', relation: '老客户，关系稳固',
      planOut: '是', budget: '是', oppCount: 1, gift: '中秋 + 春节，约 0.8 万', care: '每年两次上门回访',
      visits: 12, referral: '是', followingProject: '恒达年度维保续签', history: '2023-2025 年广播系统 3 期共 320 万',
      systems: '厂区广播 / 消防联动', amount25: 120, amount26: 168, address: '东莞市长安镇',
      lostReason: '', tier: 'A', industry: '制造业', source: '展会', owner: 'u6', team: 't2',
      status: '已成交', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-620), lastFollow: day(-16), nextFollow: day(9), remark: '年度维保合同下月到期，需提前回访。'
    },
    {
      id: 'c10', name: '厦门鹭海文旅发展有限公司', short: '鹭海文旅', usage: '景区 5 个点位，待定', scale: '51-200 人',
      competitor: '本地工程商', network: '市场经理单点', cameToHQ: '否',
      contacts: [ct('苏婉', '159****2245', '商务', '使用人', 29, '活泼、忙', '旅行', '两次未接通', 1)],
      blood: 1, phone: '159****2245', title: '商务', role: '甲方', decision: '使用人', age: 29,
      personality: '活泼、忙', hobby: '旅行', relation: '两次未接通',
      planOut: '否', budget: '否', oppCount: 0, gift: '无', care: '无有效客情',
      visits: 0, referral: '否', followingProject: '鹭海景区广播覆盖', history: '无',
      systems: '无', amount25: 0, amount26: 0, address: '厦门市思明区环岛路',
      lostReason: '', tier: 'C', industry: '文旅游乐', source: '电话开发', owner: 'u5', team: 't2',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-33), lastFollow: day(-20), nextFollow: day(-6), remark: '连续未接通，需换联系人。'
    },
    {
      id: 'c11', name: '南京磐石建筑设计院有限公司', short: '磐石设计院', usage: '图纸会审室 3 间', scale: '201-500 人',
      competitor: 'G 品牌（院方指定）', network: '所长—信息中心—院办', cameToHQ: '是',
      contacts: [ct('许立', '139****6634', '设计', '影响人', 43, '专业、讲规范', '下棋', '方案已提交，等院务会', 4),
        ct('马主任', '139****2210', '副总经理', '决策人', 50, '谨慎、按流程', '书法', '院务会决策', 2)],
      blood: 4, phone: '139****6634', title: '设计', role: '设计院', decision: '影响人', age: 43,
      personality: '专业、讲规范', hobby: '下棋', relation: '方案已提交，等院务会',
      planOut: '是', budget: '是', oppCount: 1, gift: '专业书籍 + 茶，约 0.3 万', care: '技术方案汇报 2 次',
      visits: 4, referral: '否', followingProject: '磐石院图纸会审室会议系统', history: '无',
      systems: '会议 / 录播', amount25: 0, amount26: 128, address: '南京市鼓楼区中山北路',
      lostReason: '', tier: 'B', industry: '设计院', source: '转介绍', owner: 'u4', team: 't1',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-78), lastFollow: day(-3), nextFollow: day(5), remark: '方案已提交，等待院务会评审。'
    },
    {
      id: 'c12', name: '常州锐虎机电设备有限公司', short: '锐虎机电', usage: '单项目采购 20-30 套', scale: '51-200 人',
      competitor: '低价电商渠道', network: '设备主管单点', cameToHQ: '否',
      contacts: [ct('钱勇', '132****1178', '技术', '使用人', 38, '直爽、只看价', '钓鱼', '单点联系人', 2)],
      blood: 2, phone: '132****1178', title: '技术', role: '弱电工程商', decision: '影响人', age: 38,
      personality: '直爽、只看价', hobby: '钓鱼', relation: '单点联系人',
      planOut: '否', budget: '否', oppCount: 1, gift: '无', care: '电话跟进为主',
      visits: 1, referral: '否', followingProject: '锐虎车间广播小单', history: '无',
      systems: '待定', amount25: 0, amount26: 0, address: '常州市武进区湖塘镇',
      lostReason: '', tier: 'C', industry: '制造业', source: '官网线索', owner: 'u3', team: 't1',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-45), lastFollow: day(-8), nextFollow: day(7), remark: '单值较小，适合标准化产品。'
    },
    {
      id: 'c13', name: '成都天府数智园区运营有限公司', short: '天府数智园', usage: '园区 8 栋，分期实施', scale: '1000 人以上',
      competitor: 'H 品牌 + 本地集成商', network: '运营主任—管委会—招标办', cameToHQ: '是',
      contacts: [ct('罗军', '136****9902', '项目经理', '影响人', 45, '谨慎、重合规', '打太极', '招标窗口对接', 3),
        ct('曾主任', '136****5533', '总经理', '决策人', 51, '稳重、讲政策', '书法', '管委会决策链', 2)],
      blood: 3, phone: '136****9902', title: '项目经理', role: '甲方', decision: '影响人', age: 45,
      personality: '谨慎、重合规', hobby: '打太极', relation: '招标窗口对接',
      planOut: '是', budget: '是', oppCount: 2, gift: '园区活动赞助，约 0.5 万', care: '资质材料提前预审',
      visits: 5, referral: '否', followingProject: '天府数智园广播会议总包', history: '无',
      systems: '广播 / 会议 / 大屏', amount25: 0, amount26: 0, address: '成都市天府新区兴隆湖',
      lostReason: '', tier: 'A', industry: '园区运营', source: '展会', owner: 'u6', team: 't2',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: ['u1'],
      createdAt: day(-132), lastFollow: day(-2), nextFollow: day(1), remark: '招投标流程中，需准备资质与案例。'
    },
    {
      id: 'c14', name: '武汉长江智造装备有限公司', short: '长江智造', usage: '新厂区 2 栋', scale: '501-1000 人',
      competitor: '未明确', network: '项目办—采购—副总', cameToHQ: '否',
      contacts: [ct('田甜', '133****5561', '项目经理', '影响人', 32, '细致、按节点', '瑜伽', '新厂区项目对接', 2)],
      blood: 2, phone: '133****5561', title: '项目经理', role: '总承包商', decision: '影响人', age: 32,
      personality: '细致、按节点', hobby: '瑜伽', relation: '新厂区项目对接',
      planOut: '否', budget: '否', oppCount: 1, gift: '无', care: '需求初步沟通',
      visits: 1, referral: '否', followingProject: '长江智造新厂区广播', history: '无',
      systems: '待定', amount25: 0, amount26: 0, address: '武汉市东西湖区',
      lostReason: '', tier: 'B', industry: '制造业', source: '客户推荐', owner: 'u2', team: 't1',
      status: '潜在', poolAt: null, approval: '待审批', collaborators: [],
      createdAt: day(-16), lastFollow: day(-7), nextFollow: day(2), remark: '新联系人，需求初步沟通。'
    },
    {
      id: 'c15', name: '长沙星火教育科技有限公司', short: '星火教育', usage: '校区 12 个，待定', scale: '201-500 人',
      competitor: '无', network: '运营负责人单点', cameToHQ: '否',
      contacts: [ct('谭琳', '158****4419', '商务', '影响人', 30, '健谈、预算紧', '追剧', '预算冻结后失联', 1)],
      blood: 1, phone: '158****4419', title: '商务', role: '甲方', decision: '影响人', age: 30,
      personality: '健谈、预算紧', hobby: '追剧', relation: '预算冻结后失联',
      planOut: '否', budget: '否', oppCount: 0, gift: '无', care: '无',
      visits: 1, referral: '否', followingProject: '无', history: '无',
      systems: '无', amount25: 0, amount26: 0, address: '长沙市岳麓区',
      lostReason: '内部预算冻结，年度不采购', tier: 'C', industry: '教育', source: '电话开发', owner: 'u5', team: 't2',
      status: '已流失', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-190), lastFollow: day(-120), nextFollow: null, remark: '预算冻结，暂缓。'
    },
    {
      id: 'c16', name: '青岛蓝湾食品有限公司', short: '蓝湾食品', usage: '厂区 3 栋，年约 40 套', scale: '501-1000 人',
      competitor: 'F 品牌（低价）', network: '供应链经理—行政', cameToHQ: '否',
      contacts: [ct('曲宏', '135****7730', '采购', '决策人', 40, '实在、看服务', '海钓', '供应链决策人', 4)],
      blood: 4, phone: '135****7730', title: '采购', role: '核心成交客户', decision: '决策人', age: 40,
      personality: '实在、看服务', hobby: '海钓', relation: '供应链决策人',
      planOut: '是', budget: '是', oppCount: 1, gift: '海鲜 + 茶叶，约 0.5 万', care: '季度上门维护',
      visits: 6, referral: '是', followingProject: '蓝湾二期车间广播', history: '2024 年广播系统 98 万',
      systems: '车间广播', amount25: 98, amount26: 0, address: '青岛市城阳区',
      lostReason: '', tier: 'B', industry: '制造业', source: '转介绍', owner: 'u3', team: 't1',
      status: '已成交', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-300), lastFollow: day(-12), nextFollow: day(12), remark: '使用稳定，可做行业案例。'
    },
    {
      id: 'c17', name: '济南鲁通供应链管理有限公司', short: '鲁通供应链', usage: '仓储 6 万平', scale: '201-500 人',
      competitor: '本地两家集成商', network: '商务经理—采购', cameToHQ: '否',
      contacts: [ct('马涛', '131****2264', '商务', '影响人', 36, '精明、比价', '篮球', '比价中，价格敏感', 2)],
      blood: 2, phone: '131****2264', title: '商务', role: '弱电工程商', decision: '影响人', age: 36,
      personality: '精明、比价', hobby: '篮球', relation: '比价中，价格敏感',
      planOut: '是', budget: '否', oppCount: 1, gift: '无', care: '报价单多次修订',
      visits: 2, referral: '否', followingProject: '鲁通仓储广播与对讲', history: '无',
      systems: '广播 / 对讲', amount25: 0, amount26: 0, address: '济南市历城区',
      lostReason: '', tier: 'C', industry: '交通物流', source: '官网线索', owner: 'u4', team: 't1',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-56), lastFollow: day(-9), nextFollow: day(-3), remark: '比价中，需强化服务差异化。'
    },
    {
      id: 'c18', name: '天津滨海新材料有限公司', short: '滨海新材', usage: '新产线 1 条', scale: '201-500 人',
      competitor: 'A 品牌（技术对标）', network: '副总—设备部', cameToHQ: '是',
      contacts: [ct('魏东', '138****6673', '副总经理', '决策人', 47, '稳重、重参数', '摄影', '样机试用推动者', 3),
        ct('邓工', '138****1120', '技术', '把关人', 34, '认真、爱提问', '骑行', '现场测试对接', 3)],
      blood: 3, phone: '138****6673', title: '副总经理', role: '甲方', decision: '决策人', age: 47,
      personality: '稳重、重参数', hobby: '摄影', relation: '样机试用推动者',
      planOut: '是', budget: '否', oppCount: 1, gift: '技术资料 + 茶，约 0.2 万', care: '样机试用全程跟进',
      visits: 3, referral: '否', followingProject: '滨海新材产线广播', history: '无',
      systems: '待定', amount25: 0, amount26: 0, address: '天津市滨海新区',
      lostReason: '', tier: 'B', industry: '制造业', source: '展会', owner: 'u6', team: 't2',
      status: '跟进中', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-71), lastFollow: day(-4), nextFollow: day(8), remark: '样机试用中，反馈良好。'
    },
    {
      id: 'c19', name: '北京中衡咨询有限公司', short: '中衡咨询', usage: '总部 6 层，年服务包', scale: '1000 人以上',
      competitor: 'G 品牌（现网）', network: '合伙人—IT 部', cameToHQ: '是',
      contacts: [ct('韩雪', '186****3348', '总经理', '决策人', 49, '优雅、看品牌', '音乐会', '三年老客户，续约明确', 5)],
      blood: 5, phone: '186****3348', title: '总经理', role: '核心成交客户', decision: '决策人', age: 49,
      personality: '优雅、看品牌', hobby: '音乐会', relation: '三年老客户，续约明确',
      planOut: '是', budget: '是', oppCount: 1, gift: '年度音乐会门票，约 1.0 万', care: '高层年度答谢 + 案例共创',
      visits: 10, referral: '是', followingProject: '中衡咨询 2026 年度服务续约', history: '2023-2025 累计 520 万',
      systems: '会议 / 音视频 / 运维服务', amount25: 180, amount26: 220, address: '北京市朝阳区建国路',
      lostReason: '', tier: 'A', industry: '金融', source: '客户推荐', owner: 'u2', team: 't1',
      status: '已成交', poolAt: null, approval: '已通过', collaborators: [],
      createdAt: day(-900), lastFollow: day(-18), nextFollow: day(15), remark: '合作第三年，续约意愿明确。'
    },
    {
      id: 'c20', name: '杭州青禾数字营销有限公司', short: '青禾营销', usage: '办公区 1 层', scale: '51-200 人',
      competitor: '无', network: '客户总监单点', cameToHQ: '否',
      contacts: [ct('沈悦', '187****8825', '商务', '影响人', 28, '外向、决策快', '露营', '新线索，初次接触', 2)],
      blood: 2, phone: '187****8825', title: '商务', role: '甲方', decision: '影响人', age: 28,
      personality: '外向、决策快', hobby: '露营', relation: '新线索，初次接触',
      planOut: '否', budget: '否', oppCount: 1, gift: '无', care: '首次触达',
      visits: 0, referral: '否', followingProject: '青禾办公区会议改造', history: '无',
      systems: '待定', amount25: 0, amount26: 0, address: '杭州市余杭区未来科技城',
      lostReason: '', tier: 'C', industry: '科技互联网', source: '电话开发', owner: 'u4', team: 't1',
      status: '潜在', poolAt: null, approval: '待审批', collaborators: [],
      createdAt: day(-8), lastFollow: day(-2), nextFollow: day(0), remark: '初次接触，关注投放效率与预算。'
    }
  ];

  /* ---------------- 项目（报备台账） ---------------- */
  var projects = [
    { id: 'p01', name: '云枢智能会议系统升级', customerId: 'c01', amount: 186, cat: 'C', type: '会议', address: '杭州市滨江区江南大道', bidAt: day(18), reportAt: day(-40), renewAt: null, owner: 'u3', approval: '已通过', lastContact: day(-2), logs: [{ at: day(-2), by: 'u3', content: '现场确认一期范围与预算口径，技术侧无异议。' }, { at: day(-9), by: 'u3', content: '电话确认本月内完成方案确认。' }] },
    { id: 'p02', name: '恒锐二期车间广播改造', customerId: 'c02', amount: 220, cat: 'D', type: '广播', address: '苏州市吴中区木渎镇', bidAt: day(46), reportAt: day(-12), renewAt: null, owner: 'u2', approval: '已通过', lastContact: day(-9), logs: [{ at: day(-9), by: 'u2', content: '回访一期使用情况，二期预算已列入明年技改。' }] },
    { id: 'p03', name: '澜图园区广播会议一体化', customerId: 'c03', amount: 150, cat: 'E', type: '广播+会议', address: '宁波市北仑区春晓街道', bidAt: day(60), reportAt: day(-18), renewAt: null, owner: 'u4', approval: '已通过', lastContact: day(-5), logs: [{ at: day(-5), by: 'u4', content: '预算需重新审批，交付周期是核心关注点。' }] },
    { id: 'p04', name: '级联数据小型会议室改造', customerId: 'c04', amount: 26, cat: 'E', type: '会议', address: '上海市徐汇区漕河泾', bidAt: day(12), reportAt: day(-9), renewAt: null, owner: 'u3', approval: '待审批', lastContact: day(-13), logs: [{ at: day(-13), by: 'u3', content: '首次电话开发，客户正在选型。' }] },
    { id: 'p05', name: '中科智测声学实验室录音系统', customerId: 'c06', amount: 96, cat: 'C', type: '录播', address: '合肥市蜀山区高新区', bidAt: day(-6), reportAt: day(-30), renewAt: null, owner: 'u2', approval: '已通过', lastContact: day(-4), logs: [{ at: day(-4), by: 'u2', content: '技术评审通过，等待商务报价。' }] },
    { id: 'p06', name: '港联仓库广播点位补充', customerId: 'c07', amount: 18, cat: 'E', type: '广播', address: '广州市南沙区龙穴岛', bidAt: day(30), reportAt: day(-5), renewAt: null, owner: 'u5', approval: '已通过', lastContact: day(-6), logs: [{ at: day(-6), by: 'u5', content: '发送轻量版资料，需求边界待确认。' }] },
    { id: 'p07', name: '云链总部音视频集成', customerId: 'c08', amount: 340, cat: 'C', type: '音视频集成', address: '深圳市前海深港合作区', bidAt: day(9), reportAt: day(-60), renewAt: day(-20), owner: 'u5', approval: '已通过', lastContact: day(-1), logs: [{ at: day(-1), by: 'u5', content: '第二次商务谈判，客户希望下浮 8%。' }, { at: day(-11), by: 'u5', content: '确认采购流程：三家比价，运营总监拍板。' }] },
    { id: 'p08', name: '恒达年度维保续签', customerId: 'c09', amount: 168, cat: 'B', type: '广播', address: '东莞市长安镇', bidAt: day(-3), reportAt: day(-25), renewAt: null, owner: 'u6', approval: '已通过', lastContact: day(-16), logs: [{ at: day(-16), by: 'u6', content: '提醒维保合同下月到期，客户确认续签意向。' }] },
    { id: 'p09', name: '鹭海景区广播覆盖', customerId: 'c10', amount: 42, cat: 'F', type: '广播', address: '厦门市思明区环岛路', bidAt: day(-30), reportAt: day(-28), renewAt: null, owner: 'u5', approval: '已通过', lastContact: day(-20), logs: [{ at: day(-20), by: 'u5', content: '两次未接通，已留言；项目由本地工程商承接。' }] },
    { id: 'p10', name: '磐石院图纸会审室会议系统', customerId: 'c11', amount: 128, cat: 'C', type: '会议', address: '南京市鼓楼区中山北路', bidAt: day(21), reportAt: day(-35), renewAt: null, owner: 'u4', approval: '已通过', lastContact: day(-3), logs: [{ at: day(-3), by: 'u4', content: '方案已提交，等待院务会评审。' }] },
    { id: 'p11', name: '锐虎车间广播小单', customerId: 'c12', amount: 12, cat: 'E', type: '广播', address: '常州市武进区湖塘镇', bidAt: day(25), reportAt: day(-15), renewAt: null, owner: 'u3', approval: '已通过', lastContact: day(-8), logs: [{ at: day(-8), by: 'u3', content: '报价已发，客户比价中。' }] },
    { id: 'p12', name: '天府数智园广播会议总包', customerId: 'c13', amount: 460, cat: 'C', type: '广播+会议', address: '成都市天府新区兴隆湖', bidAt: day(14), reportAt: day(-52), renewAt: day(-10), owner: 'u6', approval: '已通过', lastContact: day(-2), logs: [{ at: day(-2), by: 'u6', content: '招投标流程中，资质材料已递交。' }] },
    { id: 'p13', name: '长江智造新厂区广播', customerId: 'c14', amount: 76, cat: 'D', type: '广播', address: '武汉市东西湖区', bidAt: day(38), reportAt: day(-8), renewAt: null, owner: 'u2', approval: '待审批', lastContact: day(-7), logs: [{ at: day(-7), by: 'u2', content: '需求初步沟通，待现场勘察。' }] },
    { id: 'p14', name: '蓝湾二期车间广播', customerId: 'c16', amount: 88, cat: 'D', type: '广播', address: '青岛市城阳区', bidAt: day(52), reportAt: day(-20), renewAt: null, owner: 'u3', approval: '已通过', lastContact: day(-12), logs: [{ at: day(-12), by: 'u3', content: '一期使用稳定，二期方案待客户内部立项。' }] },
    { id: 'p15', name: '鲁通仓储广播与对讲', customerId: 'c17', amount: 58, cat: 'D', type: '广播', address: '济南市历城区', bidAt: day(16), reportAt: day(-22), renewAt: null, owner: 'u4', approval: '已通过', lastContact: day(-9), logs: [{ at: day(-9), by: 'u4', content: '报价单已二次修订，客户仍比价。' }] },
    { id: 'p16', name: '滨海新材产线广播', customerId: 'c18', amount: 64, cat: 'C', type: '广播', address: '天津市滨海新区', bidAt: day(28), reportAt: day(-26), renewAt: null, owner: 'u6', approval: '已通过', lastContact: day(-4), logs: [{ at: day(-4), by: 'u6', content: '样机试用反馈良好，等设备部出具测试报告。' }] },
    { id: 'p17', name: '中衡咨询 2026 年度服务续约', customerId: 'c19', amount: 220, cat: 'B', type: '音视频集成', address: '北京市朝阳区建国路', bidAt: day(-10), reportAt: day(-45), renewAt: null, owner: 'u2', approval: '已通过', lastContact: day(-18), logs: [{ at: day(-18), by: 'u2', content: '续约条款确认，等客户走内部审批。' }] },
    { id: 'p18', name: '青禾办公区会议改造', customerId: 'c20', amount: 32, cat: 'E', type: '会议', address: '杭州市余杭区未来科技城', bidAt: day(40), reportAt: day(-4), renewAt: null, owner: 'u4', approval: '待审批', lastContact: day(-2), logs: [{ at: day(-2), by: 'u4', content: '初次接触，关注投放效率与预算。' }] },
    { id: 'p19', name: '恒达厂区广播三期', customerId: 'c09', amount: 120, cat: 'A', type: '广播', address: '东莞市长安镇', bidAt: day(-120), reportAt: day(-200), renewAt: null, owner: 'u6', approval: '已通过', lastContact: day(-30), logs: [{ at: day(-30), by: 'u6', content: '三期已结单，进入年度维保。' }] },
    { id: 'p20', name: '云链总部会议室改造（一期）', customerId: 'c08', amount: 96, cat: 'A', type: '会议', address: '深圳市前海深港合作区', bidAt: day(-260), reportAt: day(-300), renewAt: null, owner: 'u5', approval: '已通过', lastContact: day(-60), logs: [{ at: day(-60), by: 'u5', content: '一期已结单，客户满意度高。' }] }
  ];

  /* ---------------- 可预见项目 ---------------- */
  var foresees = [
    { id: 'f01', name: '恒锐三期智能工厂广播', customerId: 'c02', amount: 180, type: '广播', cat: 'D', expectBid: day(120), confidence: '高', status: '跟进中', owner: 'u2', next: '等二期验收后启动可研', remark: '同一决策人，预算已列入三年规划。' },
    { id: 'f02', name: '云枢集团总部园区广播', customerId: 'c01', amount: 260, type: '广播+会议', cat: 'D', expectBid: day(90), confidence: '中', status: '跟进中', owner: 'u3', next: '借一期交付做园区扩展方案', remark: '集团层面统一规划，需总部关系支持。' },
    { id: 'f03', name: '港联物流二期仓库广播', customerId: 'c07', amount: 36, type: '广播', cat: 'E', expectBid: day(150), confidence: '低', status: '跟进中', owner: 'u5', next: '先做点位勘察', remark: '单点联系，需补决策链。' },
    { id: 'f04', name: '恒达电子新厂区音视频', customerId: 'c09', amount: 150, type: '音视频集成', cat: 'D', expectBid: day(180), confidence: '高', status: '跟进中', owner: 'u6', next: '新厂区规划阶段介入', remark: '老客户扩产，关系稳固。' },
    { id: 'f05', name: '天府数智园二期会议中心', customerId: 'c13', amount: 300, type: '会议', cat: 'D', expectBid: day(200), confidence: '中', status: '跟进中', owner: 'u6', next: '一期中标后立即跟进二期', remark: '与一期强关联，一期结果决定二期。' },
    { id: 'f06', name: '中衡咨询华南分公司改造', customerId: 'c19', amount: 120, type: '会议', cat: 'D', expectBid: day(210), confidence: '中', status: '跟进中', owner: 'u2', next: '请韩总引荐华南负责人', remark: '老客户内部扩展，需跨区协作。' },
    { id: 'f07', name: '蓝湾食品三期车间扩声', customerId: 'c16', amount: 60, type: '音响', cat: 'E', expectBid: day(240), confidence: '低', status: '跟进中', owner: 'u3', next: '年度回访时了解扩产计划', remark: '扩产时间未定。' },
    { id: 'f08', name: '磐石院新院区报告厅', customerId: 'c11', amount: 220, type: '会议', cat: 'D', expectBid: day(160), confidence: '中', status: '跟进中', owner: 'u4', next: '跟进新院区设计进度', remark: '设计院自身项目，方案话语权强。' },
    { id: 'f09', name: '青禾营销直播会议室', customerId: 'c20', amount: 28, type: '录播', cat: 'E', expectBid: day(75), confidence: '低', status: '跟进中', owner: 'u4', next: '先做需求确认', remark: '新客户，需求尚不明确。' },
    { id: 'f10', name: '滨海新材二期产线扩声', customerId: 'c18', amount: 90, type: '广播', cat: 'E', expectBid: day(190), confidence: '中', status: '跟进中', owner: 'u6', next: '样机报告出来后谈二期', remark: '取决于一期试用结果。' },
    { id: 'f11', name: '星火教育校区广播（暂停）', customerId: 'c15', amount: 45, type: '广播', cat: 'F', expectBid: day(-30), confidence: '低', status: '已放弃', owner: 'u5', next: '明年预算恢复再联系', remark: '预算冻结，已失单。' }
  ];

  /* ---------------- 跟进记录 ---------------- */
  var follows = [
    { id: 'fl01', customerId: 'c01', type: '拜访', by: 'u3', at: day(-2), content: '现场拜访信息中心，确认一期范围与预算口径，技术侧无异议。', next: '整理需求清单并同步实施方案', nextAt: day(1) },
    { id: 'fl02', customerId: 'c01', type: '电话', by: 'u3', at: day(-9), content: '与周工电话沟通，客户希望本月内完成方案确认。', next: '准备同行业案例', nextAt: day(-5) },
    { id: 'fl03', customerId: 'c02', type: '拜访', by: 'u2', at: day(-9), content: '回访一期使用情况，生产副总反馈稳定，二期预算已列入明年规划。', next: '12 月提交二期可研建议', nextAt: day(6) },
    { id: 'fl04', customerId: 'c03', type: '电话', by: 'u4', at: day(-5), content: '采购主管反馈预算需重新审批，交付周期是核心关注点。', next: '补充交付排期说明', nextAt: day(-2) },
    { id: 'fl05', customerId: 'c04', type: '电话', by: 'u3', at: day(-13), content: '首次电话开发，对方表示正在做系统选型，留下了对接人。', next: '预约线上演示', nextAt: day(0) },
    { id: 'fl06', customerId: 'c06', type: '拜访', by: 'u2', at: day(-4), content: '技术评审通过，研发经理认可接口能力，等待商务报价。', next: '提交报价并跟进审批', nextAt: day(3) },
    { id: 'fl07', customerId: 'c07', type: '微信', by: 'u5', at: day(-6), content: '添加信息部主管微信，发送轻量版资料。', next: '电话确认需求边界', nextAt: day(4) },
    { id: 'fl08', customerId: 'c08', type: '拜访', by: 'u5', at: day(-1), content: '第二次商务谈判，客户希望价格下浮 8%，可考虑增加服务年限换取。', next: '内部申请价格方案', nextAt: day(2) },
    { id: 'fl09', customerId: 'c09', type: '电话', by: 'u6', at: day(-16), content: '提醒年度维保合同将于下月到期，客户确认续签意向。', next: '发送续签报价', nextAt: day(9) },
    { id: 'fl10', customerId: 'c11', type: '邮件', by: 'u4', at: day(-3), content: '提交技术方案与同行业案例，所长反馈需院务会评审。', next: '跟进院务会时间', nextAt: day(5) },
    { id: 'fl11', customerId: 'c13', type: '拜访', by: 'u6', at: day(-2), content: '递交资质材料，招标办确认形式审查通过。', next: '准备技术标', nextAt: day(1) },
    { id: 'fl12', customerId: 'c18', type: '微信', by: 'u6', at: day(-4), content: '设备部反馈样机运行稳定，测试报告本周出。', next: '拿到报告后谈二期', nextAt: day(8) }
  ];

  /* ---------------- 权限 ---------------- */
  var permRows = [
    { k: 'menu.dashboard', n: '查看工作台', d: '首页指标与待办' },
    { k: 'menu.customer', n: '查看客户管理', d: '客户列表与登记表' },
    { k: 'menu.project', n: '查看项目台账', d: '项目与可预见项目' },
    { k: 'menu.setting', n: '查看设置', d: '角色权限与账号' }
  ];
  var perms = {
    admin: { 'menu.dashboard': 1, 'menu.customer': 1, 'menu.project': 1, 'menu.setting': 1, 'cust.create': 1, 'cust.edit': 1, 'cust.del': 1, 'cust.transfer': 1, 'cust.export': 1, 'cust.approve': 1, 'cust.pool': 1, 'proj.create': 1, 'proj.edit': 1, 'proj.del': 1, 'proj.approve': 1, 'proj.cat': 1, 'sys.role': 1 },
    manager: { 'menu.dashboard': 1, 'menu.customer': 1, 'menu.project': 1, 'menu.setting': 0, 'cust.create': 1, 'cust.edit': 1, 'cust.del': 0, 'cust.transfer': 1, 'cust.export': 1, 'cust.approve': 1, 'cust.pool': 1, 'proj.create': 1, 'proj.edit': 1, 'proj.del': 0, 'proj.approve': 1, 'proj.cat': 1, 'sys.role': 0 },
    sales: { 'menu.dashboard': 1, 'menu.customer': 1, 'menu.project': 1, 'menu.setting': 0, 'cust.create': 1, 'cust.edit': 1, 'cust.del': 0, 'cust.transfer': 0, 'cust.export': 0, 'cust.approve': 0, 'cust.pool': 0, 'proj.create': 1, 'proj.edit': 1, 'proj.del': 0, 'proj.approve': 0, 'proj.cat': 0, 'sys.role': 0 }
  };
  var ROLES_META = {
    admin: { n: '设置权限', scope: 'all', desc: '全部数据，可改权限与账号' },
    manager: { n: '管理权限', scope: 'team', desc: '本团队数据，可审批与转移' },
    sales: { n: '销售权限', scope: 'self', desc: '本人数据，不可审批与导出' }
  };

  /* ---------------- 存储 ---------------- */
  function seed() {
    return {
      version: 3,
      teams: teams, users: users,
      customers: customers, projects: projects, foresees: foresees, follows: follows,
      perms: JSON.parse(JSON.stringify(perms))
    };
  }

  var DB = {
    data: null,
    KEY: KEY,
    ROLES: ROLES_META, ROWS: permRows,
    ROLES_LIST: ROLES, TIERS: TIERS, SCALES: SCALES, INDUSTRIES: INDUSTRIES, TITLES: TITLES,
    DECISIONS: DECISIONS, BLOOD: BLOOD, YESNO: YESNO, STATUS: STATUS, APPROVAL: APPROVAL,
    SOURCES: SOURCES, CATS: CATS, PTYPES: PTYPES,

    init: function () {
      var raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
      if (raw) {
        try {
          var d = JSON.parse(raw);
          if (d && d.version === 3 && d.customers && d.projects) { this.data = d; return; }
        } catch (e) { /* 落到重建 */ }
      }
      this.data = seed();
      this.save();
    },
    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* 忽略隐私模式写入失败 */ }
    },
    reset: function () { this.data = seed(); this.save(); },

    uid: function (p) { return p + Math.random().toString(36).slice(2, 8); },
    user: function (id) { return this.data.users.filter(function (u) { return u.id === id; })[0] || { id: '', name: '—', role: 'sales', team: '', title: '' }; },
    team: function (id) { return this.data.teams.filter(function (t) { return t.id === id; })[0] || { id: '', name: '—' }; },
    customer: function (id) { return this.data.customers.filter(function (c) { return c.id === id; })[0] || null; },
    project: function (id) { return this.data.projects.filter(function (p) { return p.id === id; })[0] || null; },
    foresee: function (id) { return this.data.foresees.filter(function (p) { return p.id === id; })[0] || null; },
    cat: function (k) { return CATS.filter(function (c) { return c.k === k; })[0] || CATS[4]; },
    catName: function (k) { var c = this.cat(k); return c.k + ' · ' + c.n; },
    rolesOfUser: function (u) { return u ? u.role : 'sales'; },
    mainContact: function (c) {
      if (!c || !c.contacts || !c.contacts.length) return null;
      return c.contacts.filter(function (x) { return x.n === c.contactName; })[0] || c.contacts[0];
    },
    // 未跟进天数（对齐励销云「未跟进天数」）
    idleDays: function (c) {
      var base = c.lastFollow || c.createdAt;
      return diffDays(base);
    },
    // 项目沟通是否超期（按类别频次）
    commOver: function (p) {
      var cat = this.cat(p.cat);
      if (!cat.freq) return 0;
      var d = diffDays(p.lastContact);
      return d == null ? 0 : d - cat.freq;
    },
    days: diffDays
  };

  window.DB = DB;
})();

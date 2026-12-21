/* ============================================================
   启程 CRM · 演示数据层
   说明：全部为虚构示例数据，手机号已脱敏，金额单位为「万元」
   ============================================================ */
(function () {
  'use strict';

  var STORE_KEY = 'qicheng.crm.prototype.v1';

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

  /* ---------- 可预见项目（商机池：尚未立项的预期需求） ---------- */
  var foreseeables = [
    { id: 'p01', code: 'FP-2601', name: '云枢智能二期产线数据中台', customerId: 'c01', amount: 180, confidence: '高', expectStart: ym(1, 10), owner: 'u3', team: 't1', source: '存量客户复购', status: '跟进中', nextAction: '12 月底前完成二期需求确认', createdAt: day(-40), remark: '一期方案延伸，预算已初步确认。' },
    { id: 'p02', code: 'FP-2602', name: '恒锐精密产线改造二期', customerId: 'c02', amount: 260, confidence: '中', expectStart: ym(2, 20), owner: 'u2', team: 't1', source: '存量客户复购', status: '跟进中', nextAction: '提交可研建议书', createdAt: day(-30), remark: '需等待客户年度预算下达。' },
    { id: 'p03', code: 'FP-2603', name: '天府数智园智慧运营平台扩容', customerId: 'c13', amount: 220, confidence: '高', expectStart: ym(1, 5), owner: 'u6', team: 't2', source: '中标延伸', status: '跟进中', nextAction: '招标结果确认后立项', createdAt: day(-25), remark: '与在建项目强相关。' },
    { id: 'p04', code: 'FP-2604', name: '中衡咨询知识库升级', customerId: 'c19', amount: 80, confidence: '高', expectStart: ym(0, 28), owner: 'u2', team: 't1', source: '年度续约', status: '跟进中', nextAction: '续约方案内嵌升级包', createdAt: day(-19), remark: '续约时一并签约概率较高。' },
    { id: 'p05', code: 'FP-2605', name: '云链科技供应商协同模块', customerId: 'c08', amount: 140, confidence: '中', expectStart: ym(1, 15), owner: 'u5', team: 't2', source: '项目延伸', status: '跟进中', nextAction: '主合同签约后启动', createdAt: day(-15), remark: '依赖主项目签约结果。' },
    { id: 'p06', code: 'FP-2606', name: '滨海新材质检数据采集', customerId: 'c18', amount: 120, confidence: '中', expectStart: ym(2, 8), owner: 'u6', team: 't2', source: '样机试用', status: '跟进中', nextAction: '推动试用报告签字', createdAt: day(-12), remark: '试用结果决定是否立项。' },
    { id: 'p07', code: 'FP-2607', name: '磐石设计院项目协同升级', customerId: 'c11', amount: 60, confidence: '低', expectStart: ym(3, 12), owner: 'u4', team: 't1', source: '方案延伸', status: '跟进中', nextAction: '院务会评审后评估', createdAt: day(-9), remark: '评审结果不确定。' },
    { id: 'p08', code: 'FP-2608', name: '恒达电子年度维保续签', customerId: 'c09', amount: 45, confidence: '高', expectStart: ym(0, 30), owner: 'u6', team: 't2', source: '年度续约', status: '跟进中', nextAction: '发送续签报价', createdAt: day(-7), remark: '历史合作稳定。' },
    { id: 'p09', code: 'FP-2609', name: '长江智造技改系统升级', customerId: 'c14', amount: 200, confidence: '低', expectStart: ym(4, 1), owner: 'u2', team: 't1', source: '新客户需求', status: '跟进中', nextAction: '现场需求调研', createdAt: day(-6), remark: '需求尚不明确。' },
    { id: 'p10', code: 'FP-2610', name: '蓝湾食品追溯模块增购', customerId: 'c16', amount: 50, confidence: '中', expectStart: ym(1, 20), owner: 'u3', team: 't1', source: '存量客户复购', status: '跟进中', nextAction: '结合案例回访推进', createdAt: day(-5), remark: '客户对追溯有明确诉求。' },
    { id: 'p11', code: 'FP-2611', name: '万象环保监测平台（已放弃）', customerId: 'c05', amount: 70, confidence: '低', expectStart: ym(-1, 10), owner: 'u4', team: 't1', source: '存量客户复购', status: '已放弃', nextAction: null, createdAt: day(-70), remark: '客户预算冻结。' },
    { id: 'p12', code: 'FP-2612', name: '级联数据选型试点', customerId: 'c04', amount: 35, confidence: '中', expectStart: ym(1, 25), owner: 'u3', team: 't1', source: '新客户需求', status: '跟进中', nextAction: '线上演示后确认试点范围', createdAt: day(-4), remark: '试点通过可放大。' }
  ];

  /* ---------- 正式项目 ---------- */
  var projects = [
    { id: 'j01', code: 'PJ-2601', name: '云枢智能数字化底座一期', customerId: 'c01', stage: '方案', amount: 286, probability: 60, owner: 'u3', team: 't1', startDate: day(-60), expectSign: day(35), progress: 45, from: null, remark: '方案已提交，等待技术委员会评审。' },
    { id: 'j02', code: 'PJ-2602', name: '恒锐精密产线数字化一期', customerId: 'c02', stage: '交付中', amount: 320, probability: 100, owner: 'u2', team: 't1', startDate: day(-180), expectSign: day(-120), progress: 78, from: null, remark: '一期交付中，验收预计本季度完成。' },
    { id: 'j03', code: 'PJ-2603', name: '前海云链供应商协同平台', customerId: 'c08', stage: '商务谈判', amount: 340, probability: 80, owner: 'u5', team: 't2', startDate: day(-70), expectSign: day(18), progress: 65, from: null, remark: '价格条款谈判中，争取服务年限置换。' },
    { id: 'j04', code: 'PJ-2604', name: '天府数智园智慧运营平台', customerId: 'c13', stage: '投标', amount: 460, probability: 50, owner: 'u6', team: 't2', startDate: day(-90), expectSign: day(42), progress: 35, from: null, remark: '已递交投标文件，等待开标。' },
    { id: 'j05', code: 'PJ-2605', name: '中科智测检测数据平台', customerId: 'c06', stage: '立项', amount: 96, probability: 30, owner: 'u2', team: 't1', startDate: day(-20), expectSign: day(55), progress: 15, from: null, remark: '技术评审通过，待商务报价。' },
    { id: 'j06', code: 'PJ-2606', name: '中衡咨询知识管理升级', customerId: 'c19', stage: '签约', amount: 220, probability: 95, owner: 'u2', team: 't1', startDate: day(-45), expectSign: day(7), progress: 90, from: null, remark: '合同条款已确认，走用印流程。' },
    { id: 'j07', code: 'PJ-2607', name: '恒达电子年度维保服务', customerId: 'c09', stage: '交付中', amount: 68, probability: 100, owner: 'u6', team: 't2', startDate: day(-300), expectSign: day(-290), progress: 88, from: null, remark: '年度服务执行中。' },
    { id: 'j08', code: 'PJ-2608', name: '蓝湾食品供应链追溯项目', customerId: 'c16', stage: '已结项', amount: 98, probability: 100, owner: 'u3', team: 't1', startDate: day(-260), expectSign: day(-240), progress: 100, from: null, remark: '已结项，可作为行业案例。' },
    { id: 'j09', code: 'PJ-2609', name: '磐石设计院协同设计平台', customerId: 'c11', stage: '方案', amount: 128, probability: 45, owner: 'u4', team: 't1', startDate: day(-40), expectSign: day(48), progress: 30, from: null, remark: '方案评审中。' },
    { id: 'j10', code: 'PJ-2610', name: '滨海新材质检数据试点', customerId: 'c18', stage: '立项', amount: 120, probability: 35, owner: 'u6', team: 't2', startDate: day(-15), expectSign: day(70), progress: 20, from: null, remark: '样机试用阶段。' },
    { id: 'j11', code: 'PJ-2611', name: '星火教育运营中台（丢单）', customerId: 'c15', stage: '已丢单', amount: 150, probability: 0, owner: 'u5', team: 't2', startDate: day(-140), expectSign: day(-30), progress: 0, from: null, remark: '客户预算冻结，本期丢单。' },
    { id: 'j12', code: 'PJ-2612', name: '恒锐精密二期预研', customerId: 'c02', stage: '立项', amount: 260, probability: 40, owner: 'u2', team: 't1', startDate: day(-8), expectSign: day(80), progress: 10, from: 'p02', remark: '由可预见项目 FP-2602 转入，先行预研。' }
  ];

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
      { k: 'project.stage', n: '推进项目阶段' },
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
    STAGES: ['立项', '方案', '投标', '商务谈判', '签约', '交付中', '已结项', '已丢单'],
    BOARD_STAGES: ['立项', '方案', '投标', '商务谈判', '签约', '交付中'],
    CONFIDENCE: ['高', '中', '低'],
    SOURCES: ['官网线索', '电话开发', '展会', '转介绍', '客户推荐', '存量客户复购', '项目延伸', '年度续约', '样机试用', '新客户需求', '中标延伸', '方案延伸'],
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

    project: function (id) {
      return this.data.projects.filter(function (p) { return p.id === id; })[0] || null;
    },

    foresight: function (id) {
      return this.data.foreseeables.filter(function (p) { return p.id === id; })[0] || null;
    }
  };
})();

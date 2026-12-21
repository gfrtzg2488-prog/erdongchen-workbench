/* 启程 CRM · 数据层（字典 / 演示数据 / 权限矩阵 / 存取） */
(function (global) {
  'use strict';

  var KEY = 'qicheng.crm.v4';
  var SKEY = 'qicheng.crm.session.v4';

  /* ── 系统角色（三档权限） ───────────────────── */
  var ROLES = {
    admin:   { key:'admin',   name:'设置权限', short:'设置', desc:'系统管理员：全部数据 + 角色权限与账号设置', scope:'all',  color:'#1f4ed8' },
    manager: { key:'manager', name:'管理权限', short:'管理', desc:'团队管理：本团队数据 + 客户/项目审批',       scope:'team', color:'#0f766e' },
    sales:   { key:'sales',   name:'销售权限', short:'销售', desc:'销售：仅本人负责的客户与项目',               scope:'self', color:'#b45309' }
  };

  /* ── 下拉字典 ─────────────────────────────── */
  var ROLE_LIST   = ['业主/甲方','总包方','分包方','设计院','监理单位','经销商','终端用户'];
  var TIERS       = ['战略客户','重点客户','普通客户','潜在客户','待观察'];
  var SCALES      = ['大型','中型','小型','微型'];
  var INDUSTRIES  = ['房屋建筑','市政工程','公路桥梁','轨道交通','水利水电','电力能源','石油化工','冶金工业','环保水务','医院医疗','教育科研','商业综合体','酒店文旅','数据中心','工业厂房','装饰装修','其他'];
  var TITLES      = ['董事长','总经理','副总经理','部门经理','项目经理','采购经理','技术总工','设计总监','其他'];
  var DECISION    = ['决策人','影响人','使用人','把关人'];
  var BLOOD       = ['强','中','弱'];
  var YESNO       = ['是','否'];
  var STATUS      = ['跟进中','已成交','已搁置','公海'];
  var APPROVAL    = ['已通过','待审批','已驳回'];
  var SOURCES     = ['展会','官网询盘','老客户转介绍','电话开发','陌生拜访','线上投放','合作伙伴'];
  var NATURES     = ['有限责任公司','股份有限公司','国有企业','国有独资','事业单位','民营企业','外资企业','其他'];
  var INTENTS     = ['高','中','低'];
  var STAGES      = ['线索','跟进中','立项','挂起'];
  var FCONF       = ['高','中','低'];
  var WAYS        = ['电话','微信','拜访','会议','邮件','其他'];

  /* 项目类别：A 结单 / B 成交 / C 重点 / D 潜在 / E 一般 / F 输单 */
  var CATS = {
    A: { key:'A', name:'结单', freq:7,    tone:'A', desc:'已签约结单，持续维护与复购' },
    B: { key:'B', name:'成交', freq:7,    tone:'B', desc:'已成交，交付与回款阶段' },
    C: { key:'C', name:'重点', freq:7,    tone:'C', desc:'重点推进，7 天内必须沟通' },
    D: { key:'D', name:'潜在', freq:14,   tone:'D', desc:'潜在机会，14 天内沟通' },
    E: { key:'E', name:'一般', freq:21,   tone:'E', desc:'一般机会，21 天内沟通' },
    F: { key:'F', name:'输单', freq:null, tone:'F', desc:'已输单，不纳入沟通考核' }
  };
  var CAT_KEYS = ['A','B','C','D','E','F'];

  var PTYPES = ['新建项目','改扩建项目','技改项目','维保项目','集采项目','分包项目','EPC 总承包','设计咨询','其他'];

  /* ── 权限项（12 项） ───────────────────────── */
  var PERMS = [
    { key:'cust.view',    name:'客户查看',       group:'客户管理' },
    { key:'cust.edit',    name:'客户新增/编辑',  group:'客户管理' },
    { key:'cust.del',     name:'客户删除',       group:'客户管理' },
    { key:'cust.export',  name:'客户导出',       group:'客户管理' },
    { key:'cust.approve', name:'客户审批',       group:'客户管理' },
    { key:'cust.pool',    name:'公海领取/退回',  group:'客户管理' },
    { key:'proj.view',    name:'项目查看',       group:'项目管理' },
    { key:'proj.edit',    name:'项目新增/编辑',  group:'项目管理' },
    { key:'proj.cat',     name:'项目类别调整',   group:'项目管理' },
    { key:'proj.approve', name:'项目报备审批',   group:'项目管理' },
    { key:'set.role',     name:'角色权限设置',   group:'系统设置' },
    { key:'set.user',     name:'账号管理',       group:'系统设置' }
  ];

  function permsFor(role) {
    var all = {};
    PERMS.forEach(function (p) { all[p.key] = false; });
    if (role === 'admin') {
      PERMS.forEach(function (p) { all[p.key] = true; });
    } else if (role === 'manager') {
      ['cust.view','cust.edit','cust.export','cust.approve','cust.pool',
       'proj.view','proj.edit','proj.cat','proj.approve'].forEach(function (k) { all[k] = true; });
    } else {
      ['cust.view','cust.edit','cust.pool','proj.view','proj.edit'].forEach(function (k) { all[k] = true; });
    }
    return all;
  }

  /* ── 组织 ─────────────────────────────────── */
  var TEAMS = [
    { id:'t1', name:'华东一部' },
    { id:'t2', name:'华南二部' },
    { id:'t3', name:'北方三部' }
  ];

  var USERS = [
    { id:'u1', name:'陈立', role:'admin',   team:'t1', post:'系统管理员' },
    { id:'u2', name:'王敏', role:'manager', team:'t1', post:'华东一部经理' },
    { id:'u3', name:'李强', role:'sales',   team:'t1', post:'高级客户经理' },
    { id:'u4', name:'赵蕾', role:'sales',   team:'t1', post:'客户经理' },
    { id:'u5', name:'周洋', role:'sales',   team:'t2', post:'客户经理' },
    { id:'u6', name:'孙浩', role:'manager', team:'t2', post:'华南二部经理' }
  ];

  /* ── 客户 31 列字段 ───────────────────────── */
  var REG_HEADS = [
    '序号','客户名称','客户编号','渠道角色','所属行业','客户规模','客户分层','所在省份','所在城市',
    '详细地址','单位性质','主营产品','关键联系人','联系人职务','联系电话','决策角色','关系紧密度',
    '合作意向','预计年采购额(万)','历史成交额(万)','客户来源','负责人','所属团队','协同人',
    '客户状态','审批状态','最近跟进','下次跟进','未跟进天数','建档日期','备注'
  ];

  /* 客户 seed 顺序：
     code,name,role,industry,scale,tier,province,city,address,nature,products,contact,title,phone,
     decision,blood,intent,amount,deal,source,owner,team,status,approval,lastFollow,nextFollow,createdAt,remark */
  var CUSTOMER_ROWS = [
    ['K0001','宏远建工集团','总包方','房屋建筑','大型','战略客户','江苏省','南京市','建邺区云龙山路 88 号','有限责任公司','总包施工','张建国','总经理','138****0101','决策人','强','高',1200,860,'展会','u3','t1','跟进中','已通过','2026-12-18','2026-12-24','2025-03-11','年度框架协议客户，季度拜访'],
    ['K0002','中衡建筑设计院','设计院','商业综合体','中型','重点客户','上海市','上海市','杨浦区国权路 200 号','事业单位','建筑设计','李慧','设计总监','139****0102','影响人','中','高',380,210,'老客户转介绍','u3','t1','跟进中','已通过','2026-12-15','2026-12-22','2025-05-20','图纸阶段提前介入'],
    ['K0003','嘉禾机电安装','分包方','工业厂房','中型','重点客户','浙江省','杭州市','临平区钱江路 66 号','有限责任公司','机电安装','王振华','项目经理','137****0103','使用人','强','中',260,150,'官网询盘','u4','t1','跟进中','已通过','2026-12-19','2026-12-26','2025-06-02','需安排技术交流'],
    ['K0004','城投置业','业主/甲方','商业综合体','大型','战略客户','广东省','深圳市','南山区深南大道 3001 号','国有独资','地产开发','陈明远','副总经理','135****0104','决策人','中','中',2400,1500,'展会','u2','t1','跟进中','已通过','2026-12-17','2026-12-24','2025-01-15','集采入围中'],
    ['K0005','恒信装饰工程','分包方','装饰装修','小型','普通客户','江苏省','苏州市','工业园区星湖街 18 号','有限责任公司','装饰装修','周文斌','采购经理','136****0105','把关人','弱','低',90,40,'电话开发','u4','t1','跟进中','已通过','2026-11-28','2026-12-19','2025-08-09','已报价两次未定'],
    ['K0006','泰和医院后勤中心','终端用户','医院医疗','中型','重点客户','山东省','济南市','历下区经十路 500 号','事业单位','医院运维','孙立新','部门经理','133****0106','使用人','中','中',160,95,'合作伙伴','u2','t1','跟进中','已通过','2026-12-12','2026-12-23','2025-04-18','年度维保项目'],
    ['K0007','北方能源集团','业主/甲方','电力能源','大型','战略客户','北京市','北京市','朝阳区建国路 90 号','国有独资','能源投资','刘志强','总经理','130****0107','决策人','强','高',3200,2100,'展会','u2','t1','跟进中','已通过','2026-12-20','2026-12-27','2024-11-05','集团级战略合作'],
    ['K0008','联创科技园','业主/甲方','数据中心','中型','重点客户','广东省','东莞市','松山湖园区 1 号','有限责任公司','园区运营','何嘉俊','项目经理','158****0108','影响人','中','中',420,180,'线上投放','u5','t2','跟进中','待审批','2026-12-16','2026-12-23','2026-09-01','待审批立项'],
    ['K0009','广厦工程监理','监理单位','房屋建筑','小型','普通客户','湖南省','长沙市','岳麓区麓谷大道 9 号','有限责任公司','工程监理','罗建华','技术总工','159****0109','把关人','弱','低',60,25,'陌生拜访','u5','t2','跟进中','已通过','2026-11-20','2026-12-11','2025-10-11','需先做资质评估'],
    ['K0010','中原水利建设','总包方','水利水电','大型','重点客户','河南省','郑州市','金水区农业路 108 号','有限责任公司','水利施工','马跃','副总经理','186****0110','决策人','中','中',880,600,'老客户转介绍','u5','t2','跟进中','已通过','2026-12-14','2026-12-21','2025-02-27','在建两个标段'],
    ['K0011','华美酒店管理','终端用户','酒店文旅','中型','普通客户','浙江省','宁波市','鄞州区四明路 33 号','有限责任公司','酒店运营','吴晓芸','采购经理','187****0111','把关人','中','低',120,60,'官网询盘','','t1','公海','已通过','2026-11-25','2026-12-16','2025-07-19','预算收紧，已退回公海'],
    ['K0012','三江环保水务','业主/甲方','环保水务','大型','重点客户','江苏省','无锡市','滨湖区太湖大道 1 号','国有控股','水务运营','赵国强','总经理','188****0112','决策人','强','高',760,520,'展会','u3','t1','跟进中','已通过','2026-12-18','2026-12-25','2025-03-28','年度技改计划'],
    ['K0013','金鼎钢结构','分包方','工业厂房','中型','普通客户','天津市','天津市','滨海新区海河大道 77 号','有限责任公司','钢结构','钱立群','项目经理','189****0113','使用人','弱','低',200,130,'电话开发','u5','t2','跟进中','已驳回','2026-11-10','2026-12-01','2025-09-15','报备被驳回，需重新报备'],
    ['K0014','新城教育后勤','终端用户','教育科研','小型','潜在客户','四川省','成都市','高新区天府大道 666 号','事业单位','校园运维','郑婷','部门经理','131****0114','影响人','弱','低',70,0,'线上投放','u6','t2','跟进中','待审批','2026-12-10','2026-12-20','2026-10-08','首次接触，待资质审核'],
    ['K0015','海通市政工程','总包方','市政工程','大型','重点客户','福建省','厦门市','思明区湖滨南路 55 号','有限责任公司','市政施工','林志远','副总经理','132****0115','决策人','中','高',950,700,'展会','u6','t2','跟进中','已通过','2026-12-19','2026-12-26','2025-01-09','市政管廊标段'],
    ['K0016','瑞安轨道交通','业主/甲方','轨道交通','大型','战略客户','湖北省','武汉市','江汉区解放大道 1000 号','国有独资','轨道建设','黄河','项目经理','135****0116','决策人','中','中',1800,900,'合作伙伴','u2','t1','跟进中','已通过','2026-12-13','2026-12-22','2024-12-20','需入围供应商库'],
    ['K0017','明辉照明贸易','经销商','商业综合体','中型','普通客户','广东省','广州市','天河区体育西路 12 号','有限责任公司','照明经销','曾伟','总经理','136****0117','决策人','中','中',300,240,'老客户转介绍','u4','t1','已成交','已通过','2026-12-08','2026-12-19','2025-05-06','已签年度供货协议'],
    ['K0018','东岳石化检修','终端用户','石油化工','大型','重点客户','山东省','淄博市','临淄区齐鲁大道 8 号','国有控股','石化检修','高建民','技术总工','133****0118','把关人','强','高',1100,780,'展会','u3','t1','跟进中','已通过','2026-12-17','2026-12-24','2025-02-14','装置检修窗口期'],
    ['K0019','云湖文旅开发','业主/甲方','酒店文旅','中型','潜在客户','云南省','昆明市','呈贡区春融街 18 号','有限责任公司','文旅开发','段云','副总经理','155****0119','影响人','弱','低',180,0,'官网询盘','u6','t2','跟进中','待审批','2026-12-05','2026-12-18','2026-11-02','概念设计阶段'],
    ['K0020','长江精工设备','终端用户','工业厂房','中型','待观察','安徽省','合肥市','经开区繁华大道 22 号','有限责任公司','设备制造','侯志刚','采购经理','156****0120','把关人','弱','低',140,55,'电话开发','u5','t2','已搁置','已通过','2026-09-22','2026-11-30','2025-06-25','客户预算冻结']
  ];

  /* 项目 seed：
     name,custIdx,cat,type,amount,province,city,address,bidAt,reportAt,renewAt,approval,owner,team,lastContact */
  var PROJECT_ROWS = [
    ['江宁医院机电安装总包',1,'A','EPC 总承包',860,'江苏省','南京市','江宁区上元大街 12 号','2025-02-18','2024-12-02','2026-06-30','已通过','u3','t1','2026-12-18'],
    ['滨江商业综合体设计咨询',2,'C','设计咨询',320,'上海市','上海市','杨浦区滨江大道 8 号','2026-03-10','2026-01-15','2026-12-31','已通过','u3','t1','2026-12-15'],
    ['临平工业厂房机电总包',3,'C','新建项目',240,'浙江省','杭州市','临平区兴国路 22 号','2026-01-20','2025-12-08','2026-11-30','已通过','u4','t1','2026-12-19'],
    ['南山商业中心机电工程',4,'B','新建项目',1500,'广东省','深圳市','南山区科苑南路 6 号','2025-08-15','2025-06-20','2026-09-30','已通过','u2','t1','2026-12-17'],
    ['苏州工业园精装分包',5,'D','分包项目',88,'江苏省','苏州市','工业园区星湖街 18 号','2026-02-05','2026-01-04','2026-12-01','已通过','u4','t1','2026-11-28'],
    ['泰和医院后勤维保年度',6,'A','维保项目',150,'山东省','济南市','历下区经十路 500 号','2025-11-11','2025-09-30','2026-10-31','已通过','u2','t1','2026-12-12'],
    ['丰台调压站技改工程',7,'C','技改项目',680,'北京市','北京市','丰台区科怡路 18 号','2026-04-18','2026-02-25','2027-03-31','已通过','u2','t1','2026-12-20'],
    ['数据中心二期机电',8,'D','新建项目',420,'广东省','东莞市','松山湖园区 1 号','2026-06-12','2026-05-06','2027-05-31','待审批','u5','t2','2026-12-16'],
    ['岳麓住宅监理咨询',9,'F','设计咨询',45,'湖南省','长沙市','岳麓区麓谷大道 9 号','2025-12-20','2025-11-15','2026-03-31','已通过','u5','t2','2026-08-14'],
    ['贾鲁河治理标段三',10,'B','新建项目',620,'河南省','郑州市','金水区农业路 108 号','2025-09-09','2025-07-28','2026-08-31','已通过','u5','t2','2026-12-14'],
    ['鄞州店改造机电',11,'D','改扩建项目',110,'浙江省','宁波市','鄞州区四明路 33 号','2026-05-22','2026-04-18','2026-12-31','已通过','u4','t1','2026-11-25'],
    ['太湖污水厂技改',12,'B','技改项目',520,'江苏省','无锡市','滨湖区太湖大道 1 号','2025-10-16','2025-08-25','2026-09-30','已通过','u3','t1','2026-12-18'],
    ['滨海厂房钢结构分包',13,'E','分包项目',190,'天津市','天津市','滨海新区海河大道 77 号','2026-07-08','2026-06-01','2027-01-31','已驳回','u5','t2','2026-11-10'],
    ['天府校区运维服务',14,'E','维保项目',68,'四川省','成都市','高新区天府大道 666 号','2026-09-15','2026-08-20','2026-12-31','待审批','u6','t2','2026-12-10'],
    ['环岛路管廊工程',15,'C','新建项目',900,'福建省','厦门市','思明区湖滨南路 55 号','2026-03-26','2026-02-10','2027-02-28','已通过','u6','t2','2026-12-19'],
    ['11 号线机电总承包',16,'C','EPC 总承包',1600,'湖北省','武汉市','江汉区解放大道 1000 号','2026-08-05','2026-06-18','2028-06-30','已通过','u2','t1','2026-12-13'],
    ['天河商场灯具集采供货',17,'A','集采项目',280,'广东省','广州市','天河区体育西路 12 号','2025-07-14','2025-06-02','2026-07-31','已通过','u4','t1','2026-12-08'],
    ['齐鲁装置大修技改',18,'B','技改项目',740,'山东省','淄博市','临淄区齐鲁大道 8 号','2025-12-01','2025-10-20','2026-12-31','已通过','u3','t1','2026-12-17'],
    ['春融街度假区机电',19,'D','新建项目',350,'云南省','昆明市','呈贡区春融街 18 号','2026-11-20','2026-10-15','2028-10-31','待审批','u6','t2','2026-12-05'],
    ['合肥设备产线项目',20,'A','新建项目',210,'安徽省','合肥市','经开区繁华大道 22 号','2025-06-10','2025-05-06','2026-06-30','已通过','u5','t2','2026-09-22']
  ];

  /* 可预见项目 seed：name,custIdx,type,amount,stage,expectAt,conf,status,owner,team,note */
  var FORESEE_ROWS = [
    ['江城医院二期机电',1,'EPC 总承包',900,'线索','2027-03-15','中','跟进中','u3','t1','客户已启动可研'],
    ['苏州奥体配套商业',5,'新建项目',260,'跟进中','2027-01-20','中','跟进中','u4','t1','待设计方案定稿'],
    ['通州门站技改',7,'技改项目',420,'立项','2026-12-28','高','跟进中','u2','t1','预算已列入明年计划'],
    ['松山湖三期机电',8,'新建项目',500,'线索','2027-06-10','低','跟进中','u5','t2','土地刚摘牌'],
    ['泰和医院东院区',6,'新建项目',800,'跟进中','2027-04-01','中','跟进中','u2','t1','处于方案征集阶段'],
    ['涡河治理工程',10,'新建项目',700,'立项','2027-02-10','高','跟进中','u5','t2','已列入省重点项目'],
    ['翔安管廊二期',15,'新建项目',600,'线索','2027-05-20','中','跟进中','u6','t2','可研编制中'],
    ['12 号线机电总包',16,'EPC 总承包',2200,'线索','2027-09-01','中','跟进中','u2','t1','规划已批复'],
    ['嘉兴厂房机电',3,'新建项目',180,'跟进中','2027-03-05','中','已转化','u4','t1','已转为正式项目'],
    ['乙烯二期技改',18,'技改项目',1200,'立项','2027-07-15','高','跟进中','u3','t1','需提前做技术交流'],
    ['云湖度假区二期酒店',19,'新建项目',300,'挂起','2027-11-01','低','跟进中','u6','t2','客户资金未到位']
  ];

  /* 跟进记录 seed：custIdx,at,by,way,content,nextAt */
  var FOLLOW_ROWS = [
    [1,'2026-12-18','u3','拜访','与张总沟通明年框架协议续签，确认两个在建标段由我方继续供料。','2026-12-24'],
    [1,'2026-12-05','u3','电话','确认江宁医院项目验收节点，回款按合同分期执行。','2026-12-18'],
    [2,'2026-12-15','u3','会议','参与滨江综合体方案评审，明确机电参数需求。','2026-12-22'],
    [3,'2026-12-19','u4','电话','项目经理反馈图纸已定稿，下周安排技术交流。','2026-12-26'],
    [4,'2026-12-17','u2','拜访','集采入围材料已递交，等待采购部初审结果。','2026-12-24'],
    [5,'2026-11-28','u4','微信','客户对报价仍有异议，要求下浮 5%。','2026-12-19'],
    [6,'2026-12-12','u2','拜访','维保年度合同条款基本谈妥，等待用印。','2026-12-23'],
    [7,'2026-12-20','u2','会议','集团技术口确认调压站技改方案，进入预算审批。','2026-12-27'],
    [8,'2026-12-16','u5','电话','园区二期立项审批中，预计下周出结果。','2026-12-23'],
    [12,'2026-12-18','u3','拜访','技改项目现场勘查完成，出具初步方案。','2026-12-25'],
    [16,'2026-12-13','u2','会议','入围供应商库资料待补充业绩证明。','2026-12-22'],
    [18,'2026-12-17','u3','拜访','大修窗口定在明年 5 月，需提前备货。','2026-12-24']
  ];

  function p2(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }

  function build() {
    var customers = CUSTOMER_ROWS.map(function (r, i) {
      var id = 'c' + (i + 1);
      return {
        id: id,
        code: r[0], name: r[1], role: r[2], industry: r[3], scale: r[4], tier: r[5],
        province: r[6], city: r[7], address: r[8], nature: r[9], products: r[10],
        contact: r[11], title: r[12], phone: r[13], decision: r[14], blood: r[15],
        intent: r[16], amount: r[17], dealAmount: r[18], source: r[19],
        owner: r[20], team: r[21], status: r[22], approval: r[23],
        lastFollow: r[24], nextFollow: r[25], createdAt: r[26], remark: r[27],
        collaborators: i % 3 === 0 ? ['u2'] : [],
        contacts: [
          { name: r[11], title: r[12], phone: r[13], decision: r[14], blood: r[15] }
        ]
      };
    });

    var projects = PROJECT_ROWS.map(function (r, i) {
      return {
        id: 'p' + (i + 1),
        name: r[0], customerId: 'c' + r[1], cat: r[2], type: r[3], amount: r[4],
        province: r[5], city: r[6], address: r[7],
        bidAt: r[8], reportAt: r[9], renewAt: r[10], approval: r[11],
        owner: r[12], team: r[13], lastContact: r[14],
        createdAt: r[9],
        logs: []
      };
    });

    var foresee = FORESEE_ROWS.map(function (r, i) {
      return {
        id: 'f' + (i + 1),
        name: r[0], customerId: 'c' + r[1], type: r[2], amount: r[3], stage: r[4],
        expectAt: r[5], confidence: r[6], status: r[7], owner: r[8], team: r[9],
        note: r[10], createdAt: '2026-11-01'
      };
    });

    var follows = FOLLOW_ROWS.map(function (r, i) {
      return {
        id: 'fl' + (i + 1),
        customerId: 'c' + r[0], at: r[1], by: r[2], way: r[3], content: r[4], nextAt: r[5]
      };
    });

    /* 项目沟通记录 */
    projects.forEach(function (p) {
      p.logs = [{
        at: p.lastContact, by: p.owner, cat: p.cat,
        text: '沟通进度：' + (p.cat === 'F' ? '项目已输单，记录原因并归档。' : '与客户确认当前进展，按类别要求安排下次沟通。')
      }];
    });

    var perms = { admin: permsFor('admin'), manager: permsFor('manager'), sales: permsFor('sales') };

    return {
      v: 4,
      teams: TEAMS,
      users: USERS,
      customers: customers,
      projects: projects,
      foresees: foresee,
      follows: follows,
      perms: perms,
      seq: { c: 21, p: 21, f: 12, fl: 13 }
    };
  }

  /* ── DB ───────────────────────────────────── */
  var DB = {
    KEY: KEY,
    SKEY: SKEY,
    ROLES: ROLES,
    ROLE_LIST: ROLE_LIST,
    TIERS: TIERS,
    SCALES: SCALES,
    INDUSTRIES: INDUSTRIES,
    TITLES: TITLES,
    DECISION: DECISION,
    BLOOD: BLOOD,
    YESNO: YESNO,
    STATUS: STATUS,
    APPROVAL: APPROVAL,
    SOURCES: SOURCES,
    NATURES: NATURES,
    INTENTS: INTENTS,
    STAGES: STAGES,
    FCONF: FCONF,
    WAYS: WAYS,
    CATS: CATS,
    CAT_KEYS: CAT_KEYS,
    PTYPES: PTYPES,
    PERMS: PERMS,
    REG_HEADS: REG_HEADS,
    data: null,
    session: null,

    init: function () {
      var raw = null;
      try { raw = global.localStorage.getItem(KEY); } catch (e) { raw = null; }
      if (raw) {
        try { this.data = JSON.parse(raw); } catch (e) { this.data = null; }
      }
      if (!this.data || !this.data.customers || !this.data.projects) {
        this.data = build();
        this.save();
      }
      this.readSession();
      return this.data;
    },

    save: function () {
      try { global.localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* 隐私模式忽略 */ }
    },

    reset: function () {
      this.data = build();
      this.save();
    },

    readSession: function () {
      var raw = null;
      try { raw = global.localStorage.getItem(SKEY); } catch (e) { raw = null; }
      if (!raw) { this.session = null; return null; }
      try { this.session = JSON.parse(raw); } catch (e) { this.session = null; }
      if (this.session && !this.user(this.session.userId)) this.session = null;
      return this.session;
    },

    writeSession: function (userId, role) {
      this.session = { userId: userId, role: role, at: Date.now() };
      try { global.localStorage.setItem(SKEY, JSON.stringify(this.session)); } catch (e) {}
      return this.session;
    },

    clearSession: function () {
      this.session = null;
      try { global.localStorage.removeItem(SKEY); } catch (e) {}
    },

    /* 基础查询 */
    user: function (id) {
      var list = (this.data && this.data.users) || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    },
    team: function (id) {
      var list = (this.data && this.data.teams) || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    },
    teamName: function (id) { var t = this.team(id); return t ? t.name : '—'; },
    userName: function (id) { var u = this.user(id); return u ? u.name : '未分配'; },
    customer: function (id) {
      var list = (this.data && this.data.customers) || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    },
    project: function (id) {
      var list = (this.data && this.data.projects) || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    },
    foresee: function (id) {
      var list = (this.data && this.data.foresees) || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    },
    cat: function (k) { return CATS[k] || null; },
    catName: function (k) { return CATS[k] ? CATS[k].name : '未分类'; },
    mainContact: function (c) {
      if (!c) return null;
      if (c.contacts && c.contacts.length) return c.contacts[0];
      return { name: c.contact, title: c.title, phone: c.phone, decision: c.decision, blood: c.blood };
    },
    nextId: function (t) {
      this.data.seq = this.data.seq || {};
      var n = this.data.seq[t] || 1;
      this.data.seq[t] = n + 1;
      return t + n;
    },

    /* 日期工具 */
    today: function () { return iso(new Date()); },
    days: function (d) {
      if (!d) return null;
      var p = String(d).split('-');
      if (p.length < 3) return null;
      var t = new Date(+p[0], +p[1] - 1, +p[2]).getTime();
      var now = new Date();
      var n = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      return Math.round((n - t) / 86400000);
    },
    addDays: function (n) {
      var d = new Date();
      d.setDate(d.getDate() + n);
      return iso(d);
    },
    idleDays: function (c) {
      if (!c) return null;
      if (c.status === '公海') return null;
      return c.lastFollow ? this.days(c.lastFollow) : null;
    },
    commOver: function (p) {
      var meta = CATS[p.cat];
      if (!meta || !meta.freq) return null;
      if (!p.lastContact) return null;
      var d = this.days(p.lastContact);
      if (d === null) return null;
      return d - meta.freq;
    },
    commDue: function (p) {
      var meta = CATS[p.cat];
      if (!meta || !meta.freq || !p.lastContact) return null;
      var d = new Date(p.lastContact);
      d.setDate(d.getDate() + meta.freq);
      return iso(d);
    },

    /* 权限 */
    can: function (key) {
      var role = (this.session && this.session.role) || 'sales';
      var m = (this.data.perms && this.data.perms[role]) || {};
      return !!m[key];
    },
    myRole: function () {
      return (this.session && this.session.role) || null;
    },
    me: function () {
      return this.session ? this.user(this.session.userId) : null;
    },
    scope: function () {
      var r = this.myRole();
      return r && ROLES[r] ? ROLES[r].scope : 'self';
    },
    inScope: function (ownerId) {
      var s = this.scope();
      if (s === 'all') return true;
      var me = this.me();
      if (!me) return false;
      if (s === 'self') return ownerId === me.id;
      /* team */
      var owner = this.user(ownerId);
      return !!owner && owner.team === me.team;
    },

    /* 写入 */
    record: function (payload) {
      this.data.customers.push(payload);
      this.save();
    },
    followsOf: function (cid) {
      return (this.data.follows || []).filter(function (f) { return f.customerId === cid; })
        .sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    },
    projectsOf: function (cid) {
      return (this.data.projects || []).filter(function (p) { return p.customerId === cid; });
    },
    foreseeOf: function (cid) {
      return (this.data.foresees || []).filter(function (f) { return f.customerId === cid; });
    },
    agg: function () {
      var self = this;
      var cs = this.data.customers, ps = this.data.projects, fs = this.data.foresees;
      var inScopeC = cs.filter(function (c) { return self.inScope(c.owner); });
      var inScopeP = ps.filter(function (p) { return self.inScope(p.owner); });
      var amount = 0, deal = 0, over = 0, idle = 0, pending = 0;
      inScopeC.forEach(function (c) {
        amount += +c.amount || 0;
        deal += +c.dealAmount || 0;
        if (c.approval === '待审批') pending++;
        var i = self.idleDays(c);
        if (i !== null && i >= 15) idle++;
      });
      inScopeP.forEach(function (p) {
        var o = self.commOver(p);
        if (o !== null && o > 0) over++;
      });
      return {
        customers: inScopeC.length,
        projects: inScopeP.length,
        foresee: fs.filter(function (f) { return self.inScope(f.owner); }).length,
        amount: amount,
        deal: deal,
        commOver: over,
        idle: idle,
        pending: pending
      };
    }
  };

  global.DB = DB;
})(window);

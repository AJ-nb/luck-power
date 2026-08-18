const fs = require("node:fs");
const path = require("node:path");

function extractObject(filePath, variableName, closingMarker) {
  const source = fs.readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
  const start = source.indexOf(`const ${variableName} = `);
  const end = source.indexOf(closingMarker, start);
  if (start < 0 || end < 0) throw new Error(`Cannot extract ${variableName} from ${filePath}`);
  const expression = source.slice(start + `const ${variableName} = `.length, end).trim().replace(/;$/, "");
  return Function(`"use strict"; return (${expression});`)();
}

function buildDemoData(repoRoot, imageDataUrl) {
  const overview = extractObject(
    path.join(repoRoot, "shared", "visual-overview.test.ts"),
    "fixture",
    "\n\ndescribe("
  );
  const analysis = extractObject(
    path.join(repoRoot, "shared", "visual-analysis.test.ts"),
    "validAnalysis",
    "\n\ndescribe("
  );

  Object.assign(overview, {
    title: "分层光感的桌面氛围灯",
    summary: "柔光罩、金属环与深色底座形成三段式体块，旋钮以局部凸起建立操作焦点。",
    domain: "工业设计 / 小家电",
    primarySubject: "桌面氛围灯",
    visualIntent: "用克制体块和暖光反差表达安静、可靠的桌面陪伴感",
    learningValue: "观察同一圆柱母题如何通过比例、材质边界和功能件形成清晰层级",
    formSnapshot: {
      silhouette: "低重心圆柱叠层",
      primaryVolumes: ["大体量圆柱柔光罩", "短粗深色底座"],
      structureCues: ["金属环形过渡", "正面旋钮", "三条水平装配边界"]
    },
    designLanguage: [
      { term: "克制几何", evidence: ["圆柱母题贯穿主体", "装饰元素少"], effect: "让轮廓稳定且易识别", confidence: 0.88 },
      { term: "材料分层", evidence: ["透光罩、拉丝金属、深色底座并置"], effect: "用材质差异代替额外装饰", confidence: 0.82 }
    ],
    designTechniques: [
      { technique: "三段式体块分层", evidence: ["上中下三种表面连续环绕"], transferableRule: "先用体块比例建立层级，再用材料强化边界", confidence: 0.86 },
      { technique: "功能件局部强调", evidence: ["旋钮突出于深色底座"], transferableRule: "让操作件成为唯一小尺度焦点", confidence: 0.8 }
    ],
    cmfSnapshot: {
      colorRoles: ["暖白发光主体", "银灰过渡环", "炭黑承重底座"],
      materialCues: ["半透扩散体", "方向性金属纹理", "细砂深色硬质表面"],
      finishCues: ["柔和透光", "横向拉丝", "低光泽细砂"]
    },
    designDna: [
      { mechanism: "大透光体与短底座的体量反差", evidence: ["上部高度明显大于底座"], variableToExplore: "改变上下体量比与过渡环厚度", confidence: 0.85 },
      { mechanism: "单一旋钮打破轴对称", evidence: ["正面仅有一个圆形控制件"], variableToExplore: "改变旋钮尺度、位置和触感反馈", confidence: 0.79 }
    ],
    recommendedDeepDives: ["旋钮人因与交互", "散热与装配", "光学扩散结构"],
    biggestUnknown: "真实灯罩材料、内部光学结构、散热路径与旋钮功能无法由单张图确认",
    confidence: {
      overall: 0.81,
      observed: ["三段式圆柱体块", "正面圆形旋钮", "暖色发光"],
      inferred: ["可能使用扩散罩、拉丝金属环和模塑底座"],
      unknown: ["真实材料牌号", "壁厚与装配", "灯源与散热", "Pantone 实体色号"]
    }
  });

  analysis.title = "分层光感桌面氛围灯";
  analysis.description = "单一桌面灯位于中性棚拍背景中，柔光罩、金属环、深色底座与旋钮完整可见。";
  analysis.visualIntent = "清晰展示三段式结构、暖光氛围和正面控制关系";
  analysis.designIntelligence = {
    domain: "工业设计 / 小家电 / 灯具",
    designLanguage: [
      { term: "克制几何", visualEvidence: ["圆柱母题贯穿主体", "低装饰表面"], effect: "建立安静、稳定且易识别的产品感", confidence: 0.88 },
      { term: "材料分层", visualEvidence: ["透光罩、金属环、深色底座形成连续水平带"], effect: "用 CMF 差异表达功能层级", confidence: 0.83 }
    ],
    designTechniques: [
      {
        technique: "三段式体块分层",
        implementation: "上部大体量柔光罩、中部薄金属环、下部短粗底座沿同一轴线叠合",
        evidence: ["三条清晰水平边界", "上中下表面反射特征不同"],
        transferableRule: "先控制主次体量比，再用材料边界强化功能层级",
        misuseRisk: "分层过多会使产品显得零碎，并增加装配与公差负担",
        confidence: 0.86
      },
      {
        technique: "功能件局部强调",
        implementation: "仅让圆形旋钮突出深色底座，并以金属边缘形成明度对比",
        evidence: ["正面唯一突出小体块", "旋钮边缘与底座反差明显"],
        transferableRule: "把最常用操作件设为唯一高对比小尺度焦点",
        misuseRisk: "若位置或直径缺少人因验证，视觉焦点不等于可用性",
        confidence: 0.8
      }
    ],
    formLineageHypotheses: [
      {
        hypothesis: "可能借用便携灯、实验仪器或桌面音箱的轴对称原型",
        visualBasis: ["短粗圆柱底座", "环形分层", "单旋钮控制"],
        alternativeExplanation: "也可能只是模塑、旋压和装配效率共同导出的基础几何",
        verificationQueries: ["cylindrical ambient lamp rotary control industrial design", "layered cylindrical appliance design"],
        confidence: 0.39
      }
    ],
    analogousStrategies: [
      {
        strategy: "以单一母题统一不同材料部件",
        sharedMechanism: ["同轴圆柱", "环形接缝", "连续轮廓"],
        meaningfulDifference: ["不同品类的操作、散热和声学约束不同"],
        applicableDomains: ["小家电", "桌面音箱", "香氛设备", "照明"],
        searchQueries: ["coaxial layered product design material transition"],
        confidence: 0.74
      }
    ],
    transferablePrinciples: [
      {
        principle: "用体块与材料共同表达层级",
        preserve: ["主次体量差", "功能边界可读"],
        adapt: ["截面形状", "材料组合", "控制件位置"],
        avoidCopying: ["具体高宽比例", "旋钮和接缝细节"],
        validationMethod: ["轮廓缩略图比较", "装配爆炸图", "操作可达性测试"]
      }
    ],
    recommendedDirections: [
      {
        directionType: "设计语言",
        name: "柔和解构",
        rationale: "可通过轻微错位或局部显露连接，让三段结构更有张力，同时保留柔和轮廓。",
        transferableMechanisms: ["偏移接缝", "局部暴露连接", "不对称小体块"],
        variablesToChange: ["接缝位置", "旋钮轴线", "过渡环厚度"],
        misuseRisk: "过度错位可能破坏防尘、装配和视觉稳定性",
        searchQueries: ["soft deconstruction product design exposed joint"],
        confidence: 0.57
      },
      {
        directionType: "设计手法",
        name: "功能分色",
        rationale: "让操作区与发光区形成更明确的色彩职责，有助于缩短第一次使用时的判断。",
        transferableMechanisms: ["操作区对比", "状态色克制使用"],
        variablesToChange: ["底座明度", "旋钮强调色", "光色温"],
        misuseRisk: "强调色过多会削弱安静氛围",
        searchQueries: ["functional color zoning small appliance design"],
        confidence: 0.63
      }
    ],
    referenceCandidates: [
      {
        referenceType: "设计师",
        name: "Dieter Rams",
        relevance: "可作为低装饰、功能层级与单一操作焦点的核验入口",
        sharedMechanisms: ["低装饰", "清晰功能层级", "几何秩序"],
        avoidCopying: ["具体轮廓", "标志性细节"],
        verificationQueries: ["Dieter Rams cylindrical appliance control design"],
        evidenceType: "知识候选",
        confidence: 0.48
      },
      {
        referenceType: "设计师",
        name: "Naoto Fukasawa",
        relevance: "可用于研究柔和体块、直觉操作和家居环境中的克制存在感",
        sharedMechanisms: ["柔和转折", "操作关系简化"],
        avoidCopying: ["作品比例", "操作件造型"],
        verificationQueries: ["Naoto Fukasawa ambient lamp appliance design"],
        evidenceType: "知识候选",
        confidence: 0.43
      }
    ],
    learningBrief: {
      learningValue: "学习如何用同一几何母题连接发光、过渡和承重三个功能层",
      signatureMechanisms: [
        {
          mechanism: "同轴三段体块 + 单一操作焦点",
          evidence: ["上中下同轴叠合", "仅一个正面旋钮"],
          preserve: ["主次层级清楚", "操作焦点唯一"],
          vary: ["截面", "层高", "旋钮交互", "材料组合"],
          avoidCopying: ["原图具体比例和接缝位置"],
          confidence: 0.84
        }
      ],
      decisionTradeoffs: [
        {
          decision: "用大体量柔光罩压过底座",
          apparentBenefit: "发光体验成为视觉主体，整体显得轻柔",
          likelyCost: "可能带来重心、眩光、热管理与易碎风险",
          evidence: ["柔光罩高度明显大于底座"],
          verification: ["重心测试", "照度与眩光测试", "跌落与温升验证"],
          confidence: 0.56
        }
      ],
      studyExercise: {
        brief: "为阅读、助眠、氛围三种场景各设计一款原创桌面灯",
        constraintsToKeep: ["功能层级可读", "控制件一眼可见"],
        variablesToChange: ["体量比", "截面", "光色", "操作方式"],
        successCriteria: ["缩略图能区分三种场景", "盲操作不混淆", "结构可装配"],
        evidenceToCollect: ["轮廓矩阵", "操作测试记录", "温升与照度数据"]
      },
      recommendedDeepDives: ["结构与制造", "功能与人因", "CMF 与耐久", "光学与热管理"]
    },
    evidenceBoundary: {
      observed: ["三段式圆柱结构", "暖色发光", "正面旋钮", "方向性金属纹理"],
      inferred: ["材料分层和克制几何的设计语言", "可能存在扩散罩与模塑底座"],
      unknown: ["真实设计来源", "设计者意图", "内部结构", "生产工艺与安全性能"],
      overallConfidence: 0.77
    }
  };

  Object.assign(analysis.subject, {
    primary: "圆柱形桌面氛围灯",
    attributes: ["暖白透光罩", "银灰金属环", "炭黑底座", "圆形旋钮"],
    poseOrState: "直立并点亮",
    confidence: 0.97
  });
  Object.assign(analysis.sceneStructure, {
    sceneType: "工作室产品摄影",
    midground: ["桌面氛围灯"],
    background: ["中性浅灰无缝背景"],
    focalPoints: ["发光罩", "正面旋钮"],
    geometricStructure: ["垂直中心轴", "水平三段分层"],
    confidence: 0.94
  });
  Object.assign(analysis.formStructure, {
    category: "桌面灯 / 小家电",
    overallSilhouette: "低重心短粗圆柱叠层",
    primaryVolumes: ["上部大体量柔光圆柱", "下部短粗底座"],
    secondaryVolumes: ["中部薄金属环", "正面圆形旋钮"],
    proportionRelationships: ["上部约占总高 55%", "底座约占总高 30%", "过渡环约占总高 9%"],
    axesAndSymmetry: "主体围绕垂直轴近似旋转对称，旋钮打破完全对称",
    edgesAndTransitions: ["灯罩顶部为大圆角", "金属环与底座之间为窄缝硬转折"],
    openingsAndCutouts: ["未见明确散热开孔"],
    jointsAndConnections: ["灯罩与金属环水平接合", "金属环与底座通过窄缝分离", "旋钮沿水平轴伸出"],
    surfaceContinuity: ["灯罩侧壁连续", "底座外壁连续"],
    manufacturabilityNotes: ["单张图无法判断拔模、壁厚、公差、散热和灯罩固定方式"],
    confidence: 0.83
  });
  Object.assign(analysis.orthographicPlan, {
    canonicalOrientation: "旋钮所在方向定义为正面，垂直中心轴向上",
    frontDefinition: "朝向旋钮中心观察",
    leftDefinition: "从产品左侧沿宽度轴观察",
    topDefinition: "从上方向下沿中心轴观察",
    estimatedDimensionRatios: ["宽:高约为 1:1.35", "深度预计接近宽度"],
    crossViewLandmarks: ["灯罩上沿", "灯罩与金属环接缝", "金属环与底座接缝", "旋钮中心"],
    inferredSurfaceTreatment: "不可见背面按最简单旋转对称结构延续，不新增装饰或接口",
    viewConfidence: { front: 0.92, left: 0.63, top: 0.58 }
  });
  Object.assign(analysis.composition, {
    layout: "中心构图",
    subjectPlacement: "主体略偏下，四周留白",
    crop: "完整主体",
    symmetry: "主体近似轴对称，旋钮形成局部偏心",
    leadingLines: "水平分层接缝与垂直轮廓",
    perspective: "略高于平视",
    confidence: 0.92
  });
  Object.assign(analysis.colorAnalysis, {
    harmony: "暖白、银灰与炭黑的中性色层级",
    temperature: "主体暖、结构中性",
    saturation: "低饱和",
    contrast: "发光罩与底座形成高明度对比",
    distribution: "暖白发光区占主体最大面积，炭黑底座稳定重心",
    backgroundColorRole: "中性承托，不与主体争夺焦点",
    accentColorRole: "银灰金属环与旋钮边缘作为冷调小面积强调",
    grading: "轻微暖调",
    confidence: 0.9
  });

  analysis.cmfAnalysis = {
    summary: "暖白透光罩、银灰拉丝过渡环与炭黑细砂底座构成三层 CMF；颜色来自像素，材料与工艺仅为视觉候选。",
    colorSystem: {
      roles: [
        {
          role: "发光主体色",
          description: "低饱和暖白，受内部光源与曝光共同影响",
          measuredHexCandidates: ["#F2D1A0"],
          pantoneCandidates: [{ name: "Pantone 7401", coatedOrUncoated: "C", rationale: "仅按屏幕暖白与明度进行视觉近似，不代表实体色卡", confidence: 0.33 }],
          estimatedImageProportion: 0.36,
          locations: ["上部柔光罩"],
          confidence: 0.83
        },
        {
          role: "结构过渡色",
          description: "中性银灰，以方向性高光强调环形结构",
          measuredHexCandidates: ["#9B9690"],
          pantoneCandidates: [{ name: "Pantone Cool Gray 7", coatedOrUncoated: "C", rationale: "仅为显示器上的视觉近似", confidence: 0.4 }],
          estimatedImageProportion: 0.08,
          locations: ["中部金属环", "旋钮外圈"],
          confidence: 0.86
        },
        {
          role: "承重底色",
          description: "炭黑偏暖，低光泽表面压低视觉重心",
          measuredHexCandidates: ["#2D2E30"],
          pantoneCandidates: [{ name: "Pantone 426", coatedOrUncoated: "C", rationale: "仅按屏幕暗部视觉近似，受背景反射影响较大", confidence: 0.36 }],
          estimatedImageProportion: 0.18,
          locations: ["底座", "旋钮面"],
          confidence: 0.88
        }
      ],
      hierarchy: "暖白发光罩为第一层级，炭黑底座建立重心，银灰环作为结构分隔。",
      harmony: "暖白 + 中性银灰 + 炭黑",
      temperature: "暖冷平衡，发光区偏暖",
      saturation: "整体低饱和",
      contrast: "明暗对比高，综合色彩对比低",
      distribution: "暖白集中上部，深色集中下部，银灰形成窄水平带",
      interaction: "发光罩软化边缘，金属环的方向性高光强化圆柱曲率",
      backgroundInfluence: "浅灰背景会抬高底座暗部，并降低银灰与背景的分离度",
      reproductionRisks: ["曝光与白平衡会改变暖白色", "屏幕色不能替代实体色样", "发光材料不能用单一表面色复现"],
      confidence: 0.8
    },
    materialZones: [
      {
        element: "柔光罩",
        locations: ["主体上部"],
        visibleCues: ["均匀透光", "高光边界柔和", "内部细节不可见"],
        likelyMaterialFamilies: ["磨砂玻璃", "扩散级 PC 或 PMMA"],
        texture: "细雾面",
        apparentHardness: "硬质候选",
        translucency: "半透明",
        reflectance: "低强度漫反射",
        constructionClues: ["与金属环形成连续圆周接缝"],
        unknowns: ["真实材料", "壁厚", "扩散剂与透光率", "跌落性能"],
        confidence: 0.58
      },
      {
        element: "过渡环与旋钮外圈",
        locations: ["主体中部", "旋钮边缘"],
        visibleCues: ["方向性细纹", "连续金属高光"],
        likelyMaterialFamilies: ["铝合金", "不锈钢", "金属化塑料"],
        texture: "横向细拉丝候选",
        apparentHardness: "硬质",
        translucency: "不透明",
        reflectance: "中等方向性反射",
        constructionClues: ["环形独立件边界清晰"],
        unknowns: ["基材", "阳极氧化或镀层体系", "装配方式"],
        confidence: 0.69
      },
      {
        element: "底座与旋钮面",
        locations: ["主体下部", "正面旋钮"],
        visibleCues: ["细颗粒表面", "大面积低光泽", "边缘高光窄"],
        likelyMaterialFamilies: ["涂装铝合金", "模塑工程塑料"],
        texture: "细砂纹",
        apparentHardness: "硬质",
        translucency: "不透明",
        reflectance: "低强度漫反射",
        constructionClues: ["底座外壳与旋钮为独立部件"],
        unknowns: ["真实基材", "阻燃等级", "涂层耐磨性"],
        confidence: 0.64
      }
    ],
    finishZones: [
      {
        element: "柔光罩",
        glossLevel: "哑光",
        apparentRoughness: "均匀细雾面",
        textureScale: "细尺度",
        coatingOrPlatingClues: ["未见可确认涂层边界"],
        edgeTreatment: "顶部与侧壁大圆角连续",
        patternDirection: "无明显方向",
        visibleWearState: "未见明确划痕",
        unknowns: ["雾化方式与耐清洁性"],
        confidence: 0.7
      },
      {
        element: "金属环",
        glossLevel: "半哑光",
        apparentRoughness: "方向性微纹",
        textureScale: "细尺度",
        coatingOrPlatingClues: ["可能为拉丝后阳极氧化或透明保护层"],
        edgeTreatment: "上下窄圆角倒边",
        patternDirection: "水平环向",
        visibleWearState: "未见明确指纹",
        unknowns: ["表面处理体系与膜厚"],
        confidence: 0.68
      },
      {
        element: "底座",
        glossLevel: "低光泽",
        apparentRoughness: "细砂颗粒",
        textureScale: "细尺度",
        coatingOrPlatingClues: ["可能为细砂喷涂或模具纹理"],
        edgeTreatment: "底部大圆角",
        patternDirection: "无明显方向",
        visibleWearState: "未见明确磨损",
        unknowns: ["涂层耐刮、抗指纹和清洁性能"],
        confidence: 0.65
      }
    ],
    interfaces: [
      { fromElement: "柔光罩", toElement: "金属环", boundaryType: "水平环形接缝", transitionDescription: "发光半透明体与反射金属硬边相接", hardwareRelationship: "未见外露紧固件", confidence: 0.78 },
      { fromElement: "金属环", toElement: "底座", boundaryType: "窄缝", transitionDescription: "薄暗线分隔银灰与炭黑表面", hardwareRelationship: "可能隐藏卡扣或螺钉，无法确认", confidence: 0.67 },
      { fromElement: "旋钮", toElement: "底座", boundaryType: "轴向间隙", transitionDescription: "旋钮沿水平轴突出，周缘留有操作间隙", hardwareRelationship: "轴与编码器结构不可见", confidence: 0.72 }
    ],
    durabilityAndAging: [
      { category: "划痕、指纹与清洁", affectedElements: ["金属环", "底座"], visibleEvidence: ["大面积深色低光泽与方向性金属纹理"], risk: "深色细砂面和拉丝金属可能呈现油污或方向性划痕，但图片不能证明", unknowns: ["涂层硬度", "抗指纹性能"], confidence: 0.32 },
      { category: "发光与热老化", affectedElements: ["柔光罩", "内部光源"], visibleEvidence: ["主体处于点亮状态"], risk: "色漂、黄变和温升无法由单张照片评估", unknowns: ["光源寿命", "温升", "材料耐候性"], confidence: 0.22 }
    ],
    relatedReferences: {
      sourcePageUrl: "",
      productSearches: [{ label: "同轴分层桌面灯", query: "coaxial layered ambient table lamp industrial design", searchUrl: "https://www.google.com/search?q=coaxial+layered+ambient+table+lamp+industrial+design", matchedCmfFeatures: ["圆柱分层", "暖白透光", "深色底座"], relevance: "用于核验相似机制，不代表来源关系", confidence: 0.62 }],
      componentSearches: [{ label: "灯具旋钮与扩散罩", query: "lamp rotary encoder knob diffuser housing components", searchUrl: "https://www.google.com/search?q=lamp+rotary+encoder+knob+diffuser+housing+components", matchedCmfFeatures: ["圆形旋钮", "扩散罩", "环形装配"], relevance: "用于查找可能的零件类别和结构约束", confidence: 0.55 }]
    },
    evidenceBoundary: {
      observed: ["暖白发光区", "银灰方向性纹理", "炭黑细砂外观", "三个可见材料区域"],
      inferred: ["磨砂玻璃或扩散塑料", "拉丝金属或金属化表面", "涂装金属或工程塑料"],
      unknown: ["真实材料牌号", "Pantone 实体色号", "涂层配方", "壁厚与制造工艺", "耐久与热性能"],
      overallConfidence: 0.68
    }
  };

  Object.assign(analysis.lighting, {
    sourceCount: 2,
    direction: "左上方主光，正面柔和补光",
    quality: "大面积柔光",
    colorTemperature: "产品内部偏暖，环境中性",
    shadows: "右后方柔和落地阴影",
    highlights: "灯罩柔亮，金属环方向性高光",
    atmosphere: "安静、居家化",
    confidence: 0.81
  });
  Object.assign(analysis.camera, {
    shotType: "产品全景",
    angle: "略高于平视",
    depthOfField: "主体整体清晰，背景轻微虚化",
    focus: "旋钮与金属环附近",
    distortion: "轻微透视，无明显广角畸变",
    confidence: 0.66
  });
  Object.assign(analysis.style, {
    medium: "AI 生成的产品摄影示例",
    genre: "工作室产品图",
    era: "当代",
    mood: "温和、克制、可靠",
    references: [],
    postProcessing: ["背景净化", "暖光控制", "轻微锐化"],
    confidence: 0.94
  });
  analysis.materials = [
    { element: "柔光罩", material: "磨砂玻璃或扩散塑料候选", surface: "雾面", microTexture: "细雾化", opticalProperties: ["半透明", "漫射"], confidence: 0.58 },
    { element: "金属环", material: "铝合金、不锈钢或金属化塑料候选", surface: "拉丝候选", microTexture: "环向细纹", opticalProperties: ["方向性反射"], confidence: 0.69 },
    { element: "底座", material: "涂装金属或工程塑料候选", surface: "低光泽细砂", microTexture: "细颗粒", opticalProperties: ["低反射"], confidence: 0.64 }
  ];
  Object.assign(analysis.reconstruction, {
    positivePrompt: "真实工作室产品摄影，一盏同轴三段式桌面氛围灯，暖白半透明圆柱柔光罩，窄银灰拉丝金属环，短粗炭黑细砂底座，正面单一圆形旋钮，中性浅灰背景，左上方柔光，主体完整",
    negativePrompt: "品牌标识，文字，水印，人物，遮挡，多余按钮，夸张概念造型，切边，强烈镜面反射",
    aspectRatio: "3:4",
    mustPreserve: ["三段式同轴结构", "上大下小体量关系", "正面单旋钮", "暖白、银灰、炭黑层级"],
    flexibleElements: ["背景灰度", "旋钮直径", "过渡环厚度", "光色温"],
    unknowns: ["真实尺寸", "内部结构", "真实焦段与灯光参数"],
    fidelityNotes: ["保持主体完整，不裁切顶部与底部", "接缝数量与层级清楚"]
  });
  analysis.confidence = {
    overall: 0.79,
    observedFacts: ["三段式圆柱结构", "暖白发光罩", "银灰环", "炭黑底座", "正面旋钮"],
    inferredDetails: ["材料与表面处理仅为视觉候选", "内部可能包含扩散与旋钮编码器结构"],
    uncertainDetails: ["真实材料、工艺、尺寸、散热、安全、原创性与设计来源均未验证"]
  };

  const source = {
    id: "xhs-demo-lamp-v063",
    kind: "upload",
    dataUrl: imageDataUrl,
    fileName: "demo-product-ai.png",
    alt: "AI 生成的无品牌桌面氛围灯示例图",
    declaredWidth: 900,
    declaredHeight: 1200
  };
  const measured = {
    width: 900,
    height: 1200,
    aspectRatio: "3:4",
    sha256: "c6e63a9ce67c8d74416669c6ef8d30429c754c8733a4a5552de1e90804afd114",
    orientation: "portrait",
    mimeType: "image/jpeg",
    palette: [
      { hex: "#F2D1A0", rgb: { r: 242, g: 209, b: 160 }, cmyk: { c: 0, m: 14, y: 34, k: 5 }, oklch: { l: 0.87, c: 0.08, h: 76 }, proportion: 0.36, population: 3600, isDark: false, textColor: "#000000" },
      { hex: "#D6D0CA", rgb: { r: 214, g: 208, b: 202 }, cmyk: { c: 0, m: 3, y: 6, k: 16 }, oklch: { l: 0.86, c: 0.01, h: 59 }, proportion: 0.31, population: 3100, isDark: false, textColor: "#000000", deltaEFromPrimary: 13.2 },
      { hex: "#2D2E30", rgb: { r: 45, g: 46, b: 48 }, cmyk: { c: 6, m: 4, y: 0, k: 81 }, oklch: { l: 0.3, c: 0.01, h: 255 }, proportion: 0.18, population: 1800, isDark: true, textColor: "#ffffff", deltaEFromPrimary: 64.8 },
      { hex: "#9B9690", rgb: { r: 155, g: 150, b: 144 }, cmyk: { c: 0, m: 3, y: 7, k: 39 }, oklch: { l: 0.67, c: 0.01, h: 73 }, proportion: 0.08, population: 800, isDark: false, textColor: "#000000", deltaEFromPrimary: 26.5 }
    ],
    embeddedMetadata: { originalWidth: 1086, originalHeight: 1448, declaredColorSpace: "sRGB", software: "OpenAI ImageGen", locationDataExcluded: true }
  };
  const generatedAt = "2026-08-18T09:30:00.000Z";
  const sourceWithoutData = { ...source };
  delete sourceWithoutData.dataUrl;
  const materialRegions = [
    { id: "region-diffuser", name: "柔光罩", materialFamily: "磨砂玻璃 / 扩散塑料候选", finish: "细雾面", colorHex: "#F2D1A0", note: "材料未验证", rect: { x: 0.23, y: 0.18, width: 0.54, height: 0.39 }, createdAt: generatedAt },
    { id: "region-ring", name: "金属过渡环", materialFamily: "铝合金 / 不锈钢 / 金属化塑料候选", finish: "环向拉丝候选", colorHex: "#9B9690", note: "表面体系未验证", rect: { x: 0.22, y: 0.56, width: 0.56, height: 0.09 }, createdAt: generatedAt },
    { id: "region-base", name: "承重底座", materialFamily: "涂装金属 / 工程塑料候选", finish: "低光泽细砂", colorHex: "#2D2E30", note: "基材未验证", rect: { x: 0.22, y: 0.64, width: 0.57, height: 0.22 }, createdAt: generatedAt },
    { id: "region-knob", name: "旋钮", materialFamily: "复合件候选", finish: "细砂面 + 金属边", colorHex: "#2D2E30", note: "交互与结构未验证", rect: { x: 0.6, y: 0.7, width: 0.15, height: 0.12 }, createdAt: generatedAt }
  ];
  const evidenceAnchors = materialRegions.map((region) => ({
    id: region.id,
    kind: "material-region",
    label: region.name,
    rect: region.rect,
    provenance: "user-annotation",
    confidence: 1
  }));
  const evidenceLinks = [
    { id: "design-language:0", section: "design-language", claimLabel: "克制几何", evidenceText: ["圆柱母题贯穿主体"], evidenceAnchorIds: ["region-diffuser", "region-base"] },
    { id: "design-language:1", section: "design-language", claimLabel: "材料分层", evidenceText: ["透光罩、金属环、深色底座"], evidenceAnchorIds: ["region-diffuser", "region-ring", "region-base"] },
    { id: "design-technique:0", section: "design-technique", claimLabel: "三段式体块分层", evidenceText: ["三条水平边界"], evidenceAnchorIds: ["region-diffuser", "region-ring", "region-base"] },
    { id: "design-technique:1", section: "design-technique", claimLabel: "功能件局部强调", evidenceText: ["正面唯一突出小体块"], evidenceAnchorIds: ["region-knob"] }
  ];

  const overviewResult = {
    schemaVersion: "1.0",
    stage: "overview",
    generatedAt,
    model: "演示数据（未调用 API）",
    source: sourceWithoutData,
    measured,
    overview,
    previewDataUrl: imageDataUrl
  };
  const result = {
    schemaVersion: "1.2",
    stage: "complete",
    generatedAt,
    model: "演示数据（未调用 API）",
    source: sourceWithoutData,
    measured,
    reconstructionDirective: "保留三段式结构和单旋钮关系；不要照搬具体比例与接缝。",
    analysis,
    previewDataUrl: imageDataUrl,
    materialRegions,
    ocrResult: { text: "", confidence: 0, languages: ["chi_sim", "eng"], lines: [], processedAt: generatedAt },
    evidenceAnchors,
    evidenceLinks
  };
  const archiveRecord = {
    id: `${measured.sha256}:${generatedAt}`,
    generatedAt,
    updatedAt: generatedAt,
    title: analysis.title,
    sha256: measured.sha256,
    model: result.model,
    sourceLabel: "AI 生成示例图（发布演示）",
    favorite: true,
    tags: ["发布演示", "桌面灯", "证据分级"],
    result
  };

  return { source, overviewResult, result, archiveRecord };
}

module.exports = { buildDemoData };

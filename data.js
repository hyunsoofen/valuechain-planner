/**
 * 인더스트리별 밸류체인 시뮬레이션 데이터셋
 * 모든 비종단(non-terminal) 노드의 출력 share 합은 1.0으로 보존되어
 * 단계별 투입 원가 + 부가가치 = 최종 산출 가치가 정확히 일치합니다.
 */

window.VALUE_CHAIN_DATA = {
  humanoid: {
    id: 'humanoid',
    name: '휴머노이드 로봇',
    shortName: '휴머노이드',
    icon: '🤖',
    unitLabel: '$ / 대',
    currency: '$',
    tagline: '정밀 하드웨어·배터리·센서·Embodied AI가 다단계로 조합되는 대표적 융합 밸류체인',
    description:
      '희토류·반도체·배터리 소재에서 출발한 하위 부품과 AI 파운데이션 모델이 3단계 서브시스템(구동계·AI 두뇌·바디)으로 1차 조합되고, 4단계 휴머노이드 완제품으로 최종 통합된 뒤 5단계 스마트팩토리 RaaS로 확장됩니다.',
    stages: [
      { id: 0, title: '1단계 · 원재료/기초기술', subtitle: 'Raw Materials & Base Tech' },
      { id: 1, title: '2단계 · 핵심 부품/SW', subtitle: 'Core Components & AI' },
      { id: 2, title: '3단계 · 통합 서브시스템', subtitle: '1차 다중 조합 (Subsystems)' },
      { id: 3, title: '4단계 · 완제품 통합', subtitle: '최종 조합 (Humanoid OEM)' },
      { id: 4, title: '5단계 · 현장 솔루션', subtitle: 'RaaS & Deployment' }
    ],
    scenarios: [
      {
        id: 'baseline',
        name: '기본 (2026 기준)',
        desc: '초기 양산 단계의 휴머노이드 밸류체인 원가 및 부가가치 구조',
        overrides: {}
      },
      {
        id: 'mass_actuator',
        name: '액추에이터 대량양산',
        desc: '감속기·모터 대량생산으로 구동 부품 부가가치 원가 40% 절감',
        overrides: {
          hm_actuator: { valueAddPct: -40 },
          hm_joint_sys: { valueAddPct: -25 }
        }
      },
      {
        id: 'rare_earth_shock',
        name: '희토류 공급 병목',
        desc: '희토류·자석 소재 공급 충격(+90%)이 구동계와 완제품까지 전이',
        overrides: {
          hm_rare_earth: { shockPct: 90 },
          hm_actuator: { shockPct: 25 }
        }
      },
      {
        id: 'ai_software_boom',
        name: 'Embodied AI 고도화',
        desc: '범용 작업 자율성이 급상승하며 AI OS 및 RaaS 부가가치 2배 확대',
        overrides: {
          hm_ai_os: { valueAddPct: 80 },
          hm_raas: { valueAddPct: 60 }
        }
      }
    ],
    nodes: [
      // Stage 0: Raw Materials & Base Tech
      {
        id: 'hm_rare_earth',
        stage: 0,
        order: 0,
        category: 'material',
        company: 'MP Materials · POSCO',
        productName: '희토류 자석·경량 합금',
        valueAddActivity: '네오디뮴 영구자석 정련 및 고강도 알루미늄·티타늄 합금 소재화',
        baseValueAdd: 1600,
        marginNote: '고자력 자석 및 경량 구조재 원천 소재',
        inputs: []
      },
      {
        id: 'hm_battery_mat',
        stage: 0,
        order: 1,
        category: 'material',
        company: '에코프로 · Albemarle',
        productName: '하이니켈 양극재·리튬',
        valueAddActivity: '고에너지밀도 배터리용 전구체·양극 활물질 정제 및 합성',
        baseValueAdd: 800,
        marginNote: '휴머노이드 가동시간을 좌우하는 핵심 소재',
        inputs: []
      },
      {
        id: 'hm_silicon',
        stage: 0,
        order: 2,
        category: 'semiconductor',
        company: 'TSMC · Sony',
        productName: 'AI 연산 다이·센서 소자',
        valueAddActivity: '선단 공정 AI 칩 웨이퍼 제조 및 CMOS/MEMS 감각 소자 공정',
        baseValueAdd: 1800,
        marginNote: '온보드 추론 연산 및 시각·힘 센서 핵심 다이',
        inputs: []
      },
      {
        id: 'hm_foundation',
        stage: 0,
        order: 3,
        category: 'software',
        company: 'NVIDIA Isaac · DeepMind',
        productName: '물리 시뮬레이션·기초 모델',
        valueAddActivity: '대규모 물리 엔진 가상학습 데이터 생성 및 멀티모달 기초 모델 학습',
        baseValueAdd: 1500,
        marginNote: '가상환경(Sim-to-Real) 강화학습 인프라',
        inputs: []
      },

      // Stage 1: Core Components & Modules
      {
        id: 'hm_actuator',
        stage: 1,
        order: 0,
        category: 'hardware',
        company: 'Harmonic Drive · SBB테크',
        productName: '정밀 감속기·프레임리스 모터',
        valueAddActivity: '미크론 단위 기어 치형 가공, 고토크 권선 설계로 백래시 최소화',
        baseValueAdd: 4800,
        marginNote: '로봇 원가 비중이 가장 높은 핵심 정밀 구동 부품',
        inputs: [{ from: 'hm_rare_earth', share: 0.65, role: '네오디뮴 자석·특수강' }]
      },
      {
        id: 'hm_battery_pack',
        stage: 1,
        order: 1,
        category: 'hardware',
        company: 'LG에너지솔루션 · CATL',
        productName: '고출력 원통형 배터리 팩',
        valueAddActivity: '고방전 2170/4680 셀 적층, BMS 열폭주 방지 및 급속충전 제어',
        baseValueAdd: 1600,
        marginNote: '흉부 탑재형 고밀도·고안전 전원 모듈',
        inputs: [{ from: 'hm_battery_mat', share: 1.0, role: '양극재·리튬 소재' }]
      },
      {
        id: 'hm_sensor_pack',
        stage: 1,
        order: 2,
        category: 'hardware',
        company: '에이딘로보틱스 · Intel · ATI',
        productName: '3D 비전·촉각·토크 센서',
        valueAddActivity: '6축 힘/토크 정밀 보정, 촉각 어레이 패키징 및 깊이 카메라 모듈화',
        baseValueAdd: 2400,
        marginNote: '정밀 파지와 공간 인지를 담당하는 감각 모듈',
        inputs: [{ from: 'hm_silicon', share: 0.4, role: 'CMOS·MEMS 소자' }]
      },
      {
        id: 'hm_edge_soc',
        stage: 1,
        order: 3,
        category: 'semiconductor',
        company: 'NVIDIA Jetson Thor',
        productName: '온보드 AI 추론 컴퓨팅 보드',
        valueAddActivity: '저전력·초저지연 로보틱스 전용 SoC 패키징 및 TensorRT 가속기 통합',
        baseValueAdd: 2600,
        marginNote: '클라우드 없이 실시간 제어 가능한 엣지 두뇌',
        inputs: [{ from: 'hm_silicon', share: 0.6, role: '선단 AI 연산 다이' }]
      },
      {
        id: 'hm_ai_os',
        stage: 1,
        order: 4,
        category: 'software',
        company: 'Figure Helix · Physical Intel.',
        productName: 'Embodied AI · VLA 제어 SW',
        valueAddActivity: '시각-언어-행동(VLA) 정책 파인튜닝 및 전신 균형·양손 조작 알고리즘',
        baseValueAdd: 3500,
        marginNote: '범용 작업 수행 능력을 결정하는 핵심 소프트웨어',
        inputs: [{ from: 'hm_foundation', share: 1.0, role: '시뮬레이션·기초모델' }]
      },

      // Stage 2: Integrated Subsystems (1st Convergence)
      {
        id: 'hm_joint_sys',
        stage: 2,
        order: 0,
        category: 'subsystem',
        company: 'Tesla Actuator · 레인보우로보틱스',
        productName: '전신 관절 구동계·로봇 핸드',
        valueAddActivity: '28~40자유도 선형/회전 액추에이터 통합 및 정밀 촉각 피드백 5지 핸드 조립',
        baseValueAdd: 5200,
        marginNote: '구동 부품 + 촉각/토크 센서가 결합된 핵심 메카트로닉스',
        inputs: [
          { from: 'hm_actuator', share: 1.0, role: '정밀 감속기·모터 28+개' },
          { from: 'hm_sensor_pack', share: 0.55, role: '촉각·6축 힘/토크 센서' }
        ]
      },
      {
        id: 'hm_chassis_power',
        stage: 2,
        order: 1,
        category: 'subsystem',
        company: '현대위아 · 삼현 · Agility',
        productName: '경량 골격 프레임·전력 스파인',
        valueAddActivity: '충격 분산 경량 다이캐스팅 골격에 배터리·냉각·내부 하네스 배선 통합',
        baseValueAdd: 2600,
        marginNote: '경량 합금 + 배터리 팩이 결합된 몸체 플랫폼',
        inputs: [
          { from: 'hm_rare_earth', share: 0.35, role: '경량 알루미늄·티타늄 합금' },
          { from: 'hm_battery_pack', share: 1.0, role: '고출력 배터리 팩' }
        ]
      },
      {
        id: 'hm_ai_brain',
        stage: 2,
        order: 2,
        category: 'subsystem',
        company: 'NVIDIA GR00T · Boston Dynamics',
        productName: '통합 인지·판단 AI 스택',
        valueAddActivity: '3D 비전 센서 입력, 온보드 AI 보드, VLA 제어 OS를 실시간 제어 파이프라인으로 통합',
        baseValueAdd: 4200,
        marginNote: '비전 센서 + 엣지 SoC + AI OS가 결합된 통합 지능',
        inputs: [
          { from: 'hm_sensor_pack', share: 0.45, role: '3D 비전·공간 센서' },
          { from: 'hm_edge_soc', share: 1.0, role: '온보드 AI 컴퓨팅 보드' },
          { from: 'hm_ai_os', share: 1.0, role: 'VLA 제어 소프트웨어' }
        ]
      },

      // Stage 3: Final Integrated Product (Final Convergence)
      {
        id: 'hm_oem',
        stage: 3,
        order: 0,
        category: 'product',
        company: 'Tesla · Figure AI · Boston Dynamics',
        productName: '범용 휴머노이드 로봇 완제품',
        valueAddActivity: '구동계·골격·AI 두뇌의 전신 동역학 캘리브레이션, 양산 조립 및 산업 안전 인증',
        baseValueAdd: 12000,
        marginNote: '3대 핵심 서브시스템이 하나로 융합된 최종 하드웨어 플랫폼',
        inputs: [
          { from: 'hm_joint_sys', share: 1.0, role: '전신 관절·로봇 핸드' },
          { from: 'hm_chassis_power', share: 1.0, role: '경량 골격·전력 바디' },
          { from: 'hm_ai_brain', share: 1.0, role: '통합 인지·판단 AI 스택' }
        ]
      },

      // Stage 4: Deployment & RaaS
      {
        id: 'hm_raas',
        stage: 4,
        order: 0,
        category: 'service',
        company: '현대차그룹 · BMW · Amazon',
        productName: '스마트팩토리·물류 RaaS 솔루션',
        valueAddActivity: '공장 MES/ERP 연동, 다중 로봇 군집 관제, 현장 작업 학습 및 유지보수 서비스화',
        baseValueAdd: 22000,
        marginNote: '단순 판매를 넘어 인건비 대체·생산성 향상으로 창출되는 생애 가치',
        inputs: [{ from: 'hm_oem', share: 1.0, role: '휴머노이드 완제품 배치' }]
      }
    ]
  },

  ai_semi: {
    id: 'ai_semi',
    name: 'AI 반도체 · 데이터센터',
    shortName: 'AI 반도체',
    icon: '⚡',
    unitLabel: '$ / AI 서버 랙 (NVL72 기준, 단위: $100)',
    currency: '$',
    tagline: '초미세 노광·EDA·파운드리·HBM·광트랜시버가 AI 슈퍼컴퓨팅 랙으로 집결하는 구조',
    description:
      '실리콘 웨이퍼, EDA 설계, EUV 노광 장비의 가치가 파운드리와 HBM 공정으로 이어지고, 첨단 패키징(CoWoS)과 초고속 네트워킹·액체냉각이 조합되어 AI 서버 랙 및 클라우드 AI 서비스로 완성됩니다. (수치는 $100 단위 기준)',
    stages: [
      { id: 0, title: '1단계 · 소재/장비/설계', subtitle: 'Materials, EDA & Tools' },
      { id: 1, title: '2단계 · 칩 제조/메모리', subtitle: 'Foundry & HBM' },
      { id: 2, title: '3단계 · 패키징/인프라 모듈', subtitle: '1차 조합 (Accelerator & Net)' },
      { id: 3, title: '4단계 · AI 서버 랙 통합', subtitle: '최종 조합 (AI Server Rack)' },
      { id: 4, title: '5단계 · AI 클라우드/서비스', subtitle: 'Hyperscaler & AI API' }
    ],
    scenarios: [
      {
        id: 'baseline',
        name: '기본 (차세대 AI 랙)',
        desc: 'GPU·HBM·CoWoS 공급 타이트 상태의 AI 데이터센터 밸류체인',
        overrides: {}
      },
      {
        id: 'hbm_shortage',
        name: 'HBM 공급 부족',
        desc: 'HBM3E/HBM4 수율 병목으로 메모리 프리미엄 +70% 상승',
        overrides: {
          ai_hbm: { shockPct: 70 },
          ai_gpu_pkg: { shockPct: 20 }
        }
      },
      {
        id: 'custom_asic',
        name: '빅테크 자체 ASIC 확산',
        desc: '가속기 팹리스 프리미엄 완화(-30%) 및 클라우드 마진 확대',
        overrides: {
          ai_gpu_pkg: { valueAddPct: -30 },
          ai_cloud: { valueAddPct: 35 }
        }
      }
    ],
    nodes: [
      {
        id: 'ai_wafer',
        stage: 0,
        order: 0,
        category: 'material',
        company: '신에츠 · SUMCO · SK실트론',
        productName: '300mm 초고순도 실리콘 웨이퍼',
        valueAddActivity: '99.999999999% 단결정 잉곳 성장 및 나노 평탄화 연마',
        baseValueAdd: 1200,
        marginNote: '모든 로직·메모리 반도체의 물리적 기반',
        inputs: []
      },
      {
        id: 'ai_euv',
        stage: 0,
        order: 1,
        category: 'hardware',
        company: 'ASML · Applied Materials',
        productName: 'EUV 노광·식각 장비 상각가치',
        valueAddActivity: '극자외선 광학계 및 원자층 증착 장비 기술의 웨이퍼당 공정 기여',
        baseValueAdd: 2400,
        marginNote: '3nm/2nm 초미세 공정을 가능하게 하는 독점 장비',
        inputs: []
      },
      {
        id: 'ai_eda',
        stage: 0,
        order: 2,
        category: 'software',
        company: 'Synopsys · Cadence · ARM',
        productName: 'EDA 설계툴·코어 IP',
        valueAddActivity: '수천억 개 트랜지스터 배치·검증 소프트웨어 및 인터페이스 IP 라이선스',
        baseValueAdd: 1500,
        marginNote: '칩 설계 기간과 전성비를 좌우하는 설계 인프라',
        inputs: []
      },
      {
        id: 'ai_net_mat',
        stage: 0,
        order: 3,
        category: 'material',
        company: 'Coherent · 이비덴 · Vertiv',
        productName: '광소자·ABF기판·액냉 부품',
        valueAddActivity: '초고속 광레이저 소자, 다층 FC-BGA 기판 및 고효율 열교환 소재',
        baseValueAdd: 1800,
        marginNote: '초거대 AI 클러스터의 병목(전력·발열·대역폭) 해소 소재',
        inputs: []
      },

      // Stage 1
      {
        id: 'ai_foundry',
        stage: 1,
        order: 0,
        category: 'semiconductor',
        company: 'TSMC (N3/N4)',
        productName: 'AI GPU 로직 다이 (Die)',
        valueAddActivity: '설계 도면을 EUV 초미세 공정으로 웨이퍼에 식각·양산하는 고수율 제조',
        baseValueAdd: 3600,
        marginNote: '글로벌 최선단 파운드리 독점 제조 역량',
        inputs: [
          { from: 'ai_wafer', share: 0.55, role: '로직용 웨이퍼' },
          { from: 'ai_euv', share: 0.7, role: 'EUV 초미세 노광' },
          { from: 'ai_eda', share: 1.0, role: 'EDA·IP 설계 검증' }
        ]
      },
      {
        id: 'ai_hbm',
        stage: 1,
        order: 1,
        category: 'semiconductor',
        company: 'SK하이닉스 · 삼성전자 · Micron',
        productName: 'HBM3E/HBM4 초고대역폭 메모리',
        valueAddActivity: 'DRAM 다이 12~16단 수직 적층(TSV) 및 MR-MUF 방열 본딩 공정',
        baseValueAdd: 4200,
        marginNote: 'AI 연산 속도의 메모리 벽(Memory Wall)을 돌파하는 핵심 부품',
        inputs: [
          { from: 'ai_wafer', share: 0.45, role: 'DRAM용 웨이퍼' },
          { from: 'ai_euv', share: 0.3, role: '미세 패턴 공정' }
        ]
      },
      {
        id: 'ai_network',
        stage: 1,
        order: 2,
        category: 'hardware',
        company: 'Broadcom · Arista · Mellanox',
        productName: '800G/1.6T 광트랜시버·스위치',
        valueAddActivity: '수만 개 GPU 간 초저지연 통신을 위한 고속 스위치 ASIC 및 광모듈 통합',
        baseValueAdd: 2400,
        marginNote: 'GPU 클러스터 확장성을 결정하는 네트워크 신경망',
        inputs: [{ from: 'ai_net_mat', share: 0.55, role: '광소자·고속 기판' }]
      },
      {
        id: 'ai_cooling',
        stage: 1,
        order: 3,
        category: 'hardware',
        company: 'Vertiv · Delta · 슈나이더',
        productName: '직접 액체냉각(DLC)·전원 모듈',
        valueAddActivity: '랙당 120kW+ 고발열을 제어하는 콜드플레이트·CDU 및 고효율 파워 쉘프',
        baseValueAdd: 1700,
        marginNote: '고집적 AI 서버의 필수 물리 인프라',
        inputs: [{ from: 'ai_net_mat', share: 0.45, role: '열교환·전력 소재' }]
      },

      // Stage 2
      {
        id: 'ai_gpu_pkg',
        stage: 2,
        order: 0,
        category: 'subsystem',
        company: 'NVIDIA + TSMC CoWoS',
        productName: 'AI 가속기 모듈 (GPU+HBM+CUDA)',
        valueAddActivity: 'GPU 다이와 HBM을 실리콘 인터포저로 2.5D 첨단 패키징하고 CUDA 생태계 소프트웨어 가치 결합',
        baseValueAdd: 9500,
        marginNote: '가장 높은 부가가치와 마진이 집중되는 AI 핵심 엔진',
        inputs: [
          { from: 'ai_foundry', share: 1.0, role: 'AI GPU 로직 다이' },
          { from: 'ai_hbm', share: 1.0, role: 'HBM 적층 메모리' }
        ]
      },
      {
        id: 'ai_infra_kit',
        stage: 2,
        order: 1,
        category: 'subsystem',
        company: 'Amphenol · Foxconn Interconnect',
        productName: '고속 백플레인·액냉 랙 인프라',
        valueAddActivity: '구리/광 인터커넥트 케이블링과 액체냉각 매니폴드·전력 분배 장치의 일체화',
        baseValueAdd: 2100,
        marginNote: '네트워크와 냉각·전력이 통합된 고밀도 랙 백본',
        inputs: [
          { from: 'ai_network', share: 1.0, role: '초고속 스위치·광모듈' },
          { from: 'ai_cooling', share: 1.0, role: '액체냉각·전원 시스템' }
        ]
      },

      // Stage 3
      {
        id: 'ai_server_rack',
        stage: 3,
        order: 0,
        category: 'product',
        company: 'Foxconn · Quanta · Supermicro',
        productName: 'AI 슈퍼컴퓨팅 랙 시스템 (NVL72)',
        valueAddActivity: '72개 가속기, 고속 스위치, 액냉 랙의 통합 조립·번인 테스트 및 데이터센터 출하',
        baseValueAdd: 3500,
        marginNote: '단일 컴퓨팅 노드로 동작하는 초고밀도 AI 서버 완제품',
        inputs: [
          { from: 'ai_gpu_pkg', share: 1.0, role: 'AI 가속기 모듈 군집' },
          { from: 'ai_infra_kit', share: 1.0, role: '고속 인터커넥트·액냉 랙' }
        ]
      },

      // Stage 4
      {
        id: 'ai_cloud',
        stage: 4,
        order: 0,
        category: 'service',
        company: 'Microsoft · Google · OpenAI · AWS',
        productName: '생성형 AI API · 엔터프라이즈 클라우드',
        valueAddActivity: '대규모 모델 학습·추론 오케스트레이션, AI 에이전트 서비스화로 지속 매출 창출',
        baseValueAdd: 12000,
        marginNote: '하드웨어 인프라를 소프트웨어 지능 서비스로 전환',
        inputs: [{ from: 'ai_server_rack', share: 1.0, role: 'AI 서버 랙 클러스터' }]
      }
    ]
  },

  ev_auto: {
    id: 'ev_auto',
    name: '전기차 · 자율주행 (SDV)',
    shortName: '전기차 · 자율주행',
    icon: '🚗',
    unitLabel: '$ / 대',
    currency: '$',
    tagline: '전동화 파워트레인·배터리·자율주행 SDV 소프트웨어가 차량으로 융합되는 모빌리티 체인',
    description:
      '리튬·SiC 전력반도체·자율주행 센서와 차체 소재가 각각 배터리 시스템, e-파워트레인, 자율주행 컴퓨터(SDV)로 조합된 뒤 완성차 OEM에서 통합되고 로보택시·커넥티드 서비스로 진화합니다.',
    stages: [
      { id: 0, title: '1단계 · 핵심 광물/소재', subtitle: 'Minerals & Silicon' },
      { id: 1, title: '2단계 · 전장/배터리 부품', subtitle: 'Cells, SiC & Sensors' },
      { id: 2, title: '3단계 · 핵심 모듈 통합', subtitle: '1차 조합 (Power & ADAS)' },
      { id: 3, title: '4단계 · 완성차 조립 (OEM)', subtitle: '최종 조합 (SDV EV)' },
      { id: 4, title: '5단계 · 모빌리티 플랫폼', subtitle: 'Robotaxi & OTA' }
    ],
    scenarios: [
      {
        id: 'baseline',
        name: '기본 (2026 SDV 전기차)',
        desc: '배터리·전력반도체·자율주행 스택이 균형 결합된 표준 SDV 구조',
        overrides: {}
      },
      {
        id: 'lfp_cost_down',
        name: '배터리 원가 혁신',
        desc: 'LFP·셀투팩(CTP) 혁신으로 배터리 소재 및 팩 원가 35% 절감',
        overrides: {
          ev_lithium: { valueAddPct: -35 },
          ev_cell: { valueAddPct: -30 }
        }
      },
      {
        id: 'fsd_subscription',
        name: '완전자율주행 상용화',
        desc: 'L4 자율주행 소프트웨어 및 로보택시 플랫폼 부가가치 대폭 상승',
        overrides: {
          ev_ad_stack: { valueAddPct: 75 },
          ev_mobility: { valueAddPct: 85 }
        }
      }
    ],
    nodes: [
      {
        id: 'ev_lithium',
        stage: 0,
        order: 0,
        category: 'material',
        company: '포스코퓨처엠 · 에코프로 · SQM',
        productName: '리튬·양극재·음극재·분리막',
        valueAddActivity: '배터리 4대 핵심 소재 정련 및 고안정성 코팅 공정',
        baseValueAdd: 3600,
        marginNote: '전기차 주행거리와 원가의 핵심 출발점',
        inputs: []
      },
      {
        id: 'ev_sic',
        stage: 0,
        order: 1,
        category: 'semiconductor',
        company: 'Wolfspeed · STMicro · Infineon',
        productName: 'SiC 전력반도체·차량용 SoC',
        valueAddActivity: '고전압(800V) 전력 손실을 줄이는 탄화규소 웨이퍼 및 ADAS 연산 칩',
        baseValueAdd: 1800,
        marginNote: '전비 개선 및 고성능 자율주행 연산의 기반',
        inputs: []
      },
      {
        id: 'ev_steel',
        stage: 0,
        order: 2,
        category: 'material',
        company: '현대제철 · POSCO · Novelis',
        productName: '초고장력 강판·기가캐스팅 합금',
        valueAddActivity: '충돌 안전성과 차체 경량화를 동시에 확보하는 특수 합금 압연',
        baseValueAdd: 2200,
        marginNote: '배터리 하중을 지탱하는 경량 고강도 소재',
        inputs: []
      },

      // Stage 1
      {
        id: 'ev_cell',
        stage: 1,
        order: 0,
        category: 'hardware',
        company: 'LG에너지솔루션 · CATL · 삼성SDI',
        productName: '고밀도 배터리 셀',
        valueAddActivity: '전극 코팅·스태킹·활성화 공정으로 고에너지·장수명 셀 대량 생산',
        baseValueAdd: 3400,
        marginNote: '전기차 단일 부품 중 최대 원가 비중',
        inputs: [{ from: 'ev_lithium', share: 1.0, role: '배터리 4대 소재' }]
      },
      {
        id: 'ev_inverter',
        stage: 1,
        order: 1,
        category: 'hardware',
        company: '현대모비스 · Bosch · BorgWarner',
        productName: '800V SiC 인버터·구동모터',
        valueAddActivity: '직류-교류 고속 전력 변환 모듈과 고효율 헤어핀 모터 설계',
        baseValueAdd: 2300,
        marginNote: '가속 성능과 전비를 결정하는 전동화 심장',
        inputs: [{ from: 'ev_sic', share: 0.55, role: 'SiC 전력반도체' }]
      },
      {
        id: 'ev_sensor_ecu',
        stage: 1,
        order: 2,
        category: 'semiconductor',
        company: 'NVIDIA DRIVE · Hesai · LG이노텍',
        productName: '라이다·카메라·자율주행 도메인 제어기',
        valueAddActivity: '360도 센서 퓨전 하드웨어 및 차량용 중앙 집중식 컴퓨팅 보드 제작',
        baseValueAdd: 2200,
        marginNote: 'SDV 아키텍처의 눈과 중앙 신경계',
        inputs: [{ from: 'ev_sic', share: 0.45, role: '차량용 AI SoC' }]
      },
      {
        id: 'ev_body_part',
        stage: 1,
        order: 3,
        category: 'hardware',
        company: '만도 · Magna · 성우하이텍',
        productName: '기가캐스팅 차체·섀시/브레이크',
        valueAddActivity: '일체형 알루미늄 차체 주조 및 전자식 제동/조향(By-Wire) 모듈화',
        baseValueAdd: 2800,
        marginNote: '부품 수 축소 및 정밀 주행 제어 구현',
        inputs: [{ from: 'ev_steel', share: 1.0, role: '초고장력 강판·합금' }]
      },

      // Stage 2
      {
        id: 'ev_power_sys',
        stage: 2,
        order: 0,
        category: 'subsystem',
        company: '현대모비스 · BYD FinDreams',
        productName: '통합 전동화 스케이트보드 (배터리팩+PE)',
        valueAddActivity: '셀투팩(CTP) 열관리 구조, 800V 급속충전, 구동모터·인버터 일체형 통합',
        baseValueAdd: 3200,
        marginNote: '배터리 셀 + 인버터/모터가 통합된 전동화 핵심 플랫폼',
        inputs: [
          { from: 'ev_cell', share: 1.0, role: '배터리 셀 어레이' },
          { from: 'ev_inverter', share: 1.0, role: '800V 인버터·모터' }
        ]
      },
      {
        id: 'ev_ad_stack',
        stage: 2,
        order: 1,
        category: 'software',
        company: 'Tesla FSD · Waymo · 42dot',
        productName: '자율주행 SW · 차량용 OS (SDV)',
        valueAddActivity: '엔드투엔드 신경망 주행 정책, 인포테인먼트 OS 및 무선 업데이트(OTA) 통합',
        baseValueAdd: 4000,
        marginNote: '차량 출고 이후에도 가치를 높이는 소프트웨어 부가가치',
        inputs: [{ from: 'ev_sensor_ecu', share: 1.0, role: '센서·중앙 제어기' }]
      },

      // Stage 3
      {
        id: 'ev_oem',
        stage: 3,
        order: 0,
        category: 'product',
        company: '현대차·기아 · Tesla · BYD',
        productName: '스마트 자율주행 전기차 (SDV)',
        valueAddActivity: '스케이트보드 플랫폼, 기가캐스팅 차체, 자율주행 OS의 최종 조립·주행 튜닝·브랜드 가치',
        baseValueAdd: 9500,
        marginNote: '하드웨어 제조와 소프트웨어가 완결되는 완성차 단계',
        inputs: [
          { from: 'ev_power_sys', share: 1.0, role: '통합 전동화 플랫폼' },
          { from: 'ev_body_part', share: 1.0, role: '차체·By-Wire 섀시' },
          { from: 'ev_ad_stack', share: 1.0, role: '자율주행·SDV OS' }
        ]
      },

      // Stage 4
      {
        id: 'ev_mobility',
        stage: 4,
        order: 0,
        category: 'service',
        company: 'Waymo One · Uber · Tesla Network',
        productName: '로보택시·구독형 모빌리티 서비스',
        valueAddActivity: '자율주행 배차 네트워크, FSD 월 구독, V2G 에너지 거래 등 반복 수익 모델',
        baseValueAdd: 14000,
        marginNote: '차량 1대당 생애주기 서비스 부가가치 확장',
        inputs: [{ from: 'ev_oem', share: 1.0, role: 'SDV 전기차 플릿 투입' }]
      }
    ]
  },

  biopharma: {
    id: 'biopharma',
    name: '바이오 · ADC 차세대 항암제',
    shortName: '바이오 · ADC',
    icon: '🧬',
    unitLabel: '$ / 환자 1년 치료코스 (단위: $10)',
    currency: '$',
    tagline: '타깃 항체 + 독성 페이로드 + 정밀 링커가 화학적으로 결합해 신약이 되는 바이오 융합 체인',
    description:
      'AI 단백질 구조 예측과 유전체 타깃 발굴에서 출발해, 암세포를 찾아가는 단일클론항체(mAb)와 암세포를 사멸시키는 페이로드·링커가 3단계 ADC 접합 공정에서 결합하고, 글로벌 임상·허가를 거쳐 고부가가치 정밀 항암제로 완성됩니다. (수치는 $10 단위)',
    stages: [
      { id: 0, title: '1단계 · 타깃/원료 발굴', subtitle: 'AI Discovery & Reagents' },
      { id: 1, title: '2단계 · 3대 핵심 요소', subtitle: 'Antibody, Linker & Payload' },
      { id: 2, title: '3단계 · ADC 접합/CDMO', subtitle: '1차 화학적 조합 (Conjugation)' },
      { id: 3, title: '4단계 · 글로벌 임상/허가', subtitle: 'Clinical Trial & FDA Approval' },
      { id: 4, title: '5단계 · 정밀 의료 처방', subtitle: 'Commercial Therapy' }
    ],
    scenarios: [
      {
        id: 'baseline',
        name: '기본 (블록버스터 ADC)',
        desc: '항체·링커·페이로드 3요소가 결합된 차세대 표적 항암제 밸류체인',
        overrides: {}
      },
      {
        id: 'ai_discovery',
        name: 'AI 신약개발 가속',
        desc: 'AI 구조 설계로 임상 성공률 개선 및 임상개발 비용 30% 절감',
        overrides: {
          bio_ai_target: { valueAddPct: 50 },
          bio_clinical: { valueAddPct: -30 }
        }
      },
      {
        id: 'cdmo_bottleneck',
        name: 'ADC 전용 CDMO 병목',
        desc: '고활성 접합 생산설비 부족으로 CDMO 수탁 단가 +60% 상승',
        overrides: {
          bio_cdmo: { shockPct: 60 }
        }
      }
    ],
    nodes: [
      {
        id: 'bio_ai_target',
        stage: 0,
        order: 0,
        category: 'software',
        company: 'Isomorphic Labs · Illumina',
        productName: 'AI 단백질 구조·암 타깃 데이터',
        valueAddActivity: '단일세포 유전체 분석 및 AlphaFold 기반 암 특이 항원 결합 부위 설계',
        baseValueAdd: 600,
        marginNote: '신약 성공 확률을 좌우하는 타깃 발굴 지능',
        inputs: []
      },
      {
        id: 'bio_media',
        stage: 0,
        order: 1,
        category: 'material',
        company: 'Cytiva · Merck Millipore',
        productName: '세포배양 배지·정제 레진',
        valueAddActivity: '고수율 동물세포 배양용 무혈청 배지 및 친화성 크로마토그래피 소재',
        baseValueAdd: 450,
        marginNote: '바이오 의약품 원가·품질 안정성의 핵심 소부장',
        inputs: []
      },
      {
        id: 'bio_chem',
        stage: 0,
        order: 2,
        category: 'material',
        company: '정밀화학 원료사 (API)',
        productName: '고활성 합성 원료·중간체',
        valueAddActivity: '초저농도에서 암세포 DNA를 차단하는 고독성 화합물 기초 원료 합성',
        baseValueAdd: 350,
        marginNote: '초고밀폐 설비가 필요한 특수 정밀화학 소재',
        inputs: []
      },

      // Stage 1
      {
        id: 'bio_mab',
        stage: 1,
        order: 0,
        category: 'hardware',
        company: '삼성바이오로직스 · Lonza',
        productName: '표적 단일클론항체 (mAb)',
        valueAddActivity: '대규모 바이오리액터 세포 배양 및 정제를 통해 암세포만 추적하는 항체 생산',
        baseValueAdd: 1200,
        marginNote: '유도 미사일의 "탐색기" 역할',
        inputs: [
          { from: 'bio_ai_target', share: 0.7, role: '항체 서열 설계' },
          { from: 'bio_media', share: 1.0, role: '세포배양 배지·레진' }
        ]
      },
      {
        id: 'bio_linker',
        stage: 1,
        order: 1,
        category: 'subsystem',
        company: '리가켐바이오 · Synaffix',
        productName: '혈중 안정 절단형 링커 (Linker)',
        valueAddActivity: '혈액 내에서는 결합을 유지하고 암세포 내부 효소에만 반응해 분리되는 플랫폼 기술',
        baseValueAdd: 1400,
        marginNote: '부작용을 최소화하는 핵심 플랫폼 특허 기술',
        inputs: [
          { from: 'bio_ai_target', share: 0.3, role: '암 미세환경 타깃 정보' },
          { from: 'bio_chem', share: 0.4, role: '특수 링커 중간체' }
        ]
      },
      {
        id: 'bio_payload',
        stage: 1,
        order: 2,
        category: 'material',
        company: 'Daiichi Sankyo · WuXi XDC',
        productName: '고효능 세포독성 페이로드 (Payload)',
        valueAddActivity: '기존 화학항암제 대비 100~1000배 효능의 토포이소머라제 억제제 합성',
        baseValueAdd: 900,
        marginNote: '유도 미사일의 "탄두" 역할',
        inputs: [{ from: 'bio_chem', share: 0.6, role: '고활성 합성 원료' }]
      },

      // Stage 2
      {
        id: 'bio_cdmo',
        stage: 2,
        order: 0,
        category: 'subsystem',
        company: 'WuXi XDC · 삼성바이오로직스 ADC · Lonza',
        productName: 'ADC 접합 원액·동결건조 완제 (DP)',
        valueAddActivity: '항체·링커·페이로드를 균일한 약물-항체 비율(DAR)로 정밀 화학 접합 및 무균 충전',
        baseValueAdd: 1800,
        marginNote: '3가지 독립 바이오·화학 요소를 단일 분자 치료제로 조합',
        inputs: [
          { from: 'bio_mab', share: 1.0, role: '표적 항체 (유도장치)' },
          { from: 'bio_linker', share: 1.0, role: '정밀 링커 (연결장치)' },
          { from: 'bio_payload', share: 1.0, role: '세포독성 페이로드 (탄두)' }
        ]
      },

      // Stage 3
      {
        id: 'bio_clinical',
        stage: 3,
        order: 0,
        category: 'product',
        company: 'AstraZeneca · Daiichi Sankyo · Pfizer',
        productName: 'FDA 승인 ADC 블록버스터 신약',
        valueAddActivity: '글로벌 다기관 임상 1~3상 입증, 리스크 부담, 규제 허가 및 특허 독점권 확보',
        baseValueAdd: 5800,
        marginNote: '높은 임상 실패 리스크를 돌파하며 최대 부가가치 창출',
        inputs: [{ from: 'bio_cdmo', share: 1.0, role: 'GMP 인증 ADC 완제의약품' }]
      },

      // Stage 4
      {
        id: 'bio_care',
        stage: 4,
        order: 0,
        category: 'service',
        company: '글로벌 암센터 · 동반진단(CDx) 연계',
        productName: '바이오마커 맞춤형 정밀 항암 치료',
        valueAddActivity: 'HER2/TROP2 동반진단으로 최적 환자군 선별 투여 및 생존기간 연장 가치 실현',
        baseValueAdd: 2500,
        marginNote: '환자 생존율 개선과 정밀의료 생태계 완성',
        inputs: [{ from: 'bio_clinical', share: 1.0, role: '승인 ADC 신약 공급' }]
      }
    ]
  },

  aerospace: {
    id: 'aerospace',
    name: '우주항공 · 저궤도 위성',
    shortName: '우주항공·위성',
    icon: '🛰️',
    unitLabel: '$ / 위성 1기·발사·생애서비스 (단위: $1,000)',
    currency: '$',
    tagline: '우주급 소재·내방사선 칩·광학·재사용 로켓이 군집위성과 우주통신 서비스로 융합되는 체인',
    description:
      '탄소복합재·내방사선 반도체·우주광학·추진제가 위성 본체(Bus), 통신/관측 탑재체, 재사용 로켓 엔진으로 1차 조합되고, 위성체 통합과 발사 서비스가 결합해 저궤도 군집위성 네트워크 및 글로벌 우주 SaaS로 확장됩니다. (수치는 $1,000 단위)',
    stages: [
      { id: 0, title: '1단계 · 우주 소재/소자', subtitle: 'Space Materials & Rad-Hard' },
      { id: 1, title: '2단계 · 탑재체/추진계', subtitle: '1차 조합 (Bus, Payload, Engine)' },
      { id: 2, title: '3단계 · 위성 통합/발사', subtitle: 'Satellite Assy & Reuse Launch' },
      { id: 3, title: '4단계 · 군집망/지상국', subtitle: '최종 조합 (LEO Network)' },
      { id: 4, title: '5단계 · 우주 통신/데이터', subtitle: 'Space-as-a-Service' }
    ],
    scenarios: [
      {
        id: 'baseline',
        name: '기본 (재사용 발사 시대)',
        desc: '재사용 로켓과 저궤도 군집위성 양산이 결합된 뉴스페이스 표준 구조',
        overrides: {}
      },
      {
        id: 'starship_launch',
        name: '초대형 재사용 로켓 혁신',
        desc: '완전 재사용 발사체 상용화로 추진계(-45%) 및 발사 서비스(-50%) 원가 급감',
        overrides: {
          sp_engine: { valueAddPct: -45 },
          sp_launch: { valueAddPct: -50 }
        }
      },
      {
        id: 'radhard_bottleneck',
        name: '우주급 칩·광학 공급 병목',
        desc: '내방사선 반도체 수급 병목(+85%)이 탑재체와 위성 완제품 원가로 전이',
        overrides: {
          sp_radhard: { shockPct: 85 },
          sp_payload: { shockPct: 30 }
        }
      },
      {
        id: 'd2d_boom',
        name: '스마트폰 직결(D2D)·AI 관측 확산',
        desc: 'Direct-to-Cell 통신 및 실시간 AI 위성영상 구독으로 5단계 서비스 가치 급증',
        overrides: {
          sp_network: { valueAddPct: 30 },
          sp_saas: { valueAddPct: 70 }
        }
      }
    ],
    nodes: [
      // Stage 0
      {
        id: 'sp_composite',
        stage: 0,
        order: 0,
        category: 'material',
        company: 'Toray · Hexcel · 한국카본',
        productName: '우주급 탄소복합재·내열합금',
        valueAddActivity: '초경량 고강성 탄소섬유 프리프레그 및 로켓 연소실용 초내열 니켈·티타늄 합금 제조',
        baseValueAdd: 120,
        marginNote: '발사 질량 1kg당 비용을 결정하는 핵심 경량·내열 소재',
        inputs: []
      },
      {
        id: 'sp_radhard',
        stage: 0,
        order: 1,
        category: 'semiconductor',
        company: 'BAE · Microchip · Wolfspeed',
        productName: '내방사선 반도체·GaN RF 소자',
        valueAddActivity: '우주 방사선(SEE/TID) 차폐 프로세서 및 고효율 질화갈륨(GaN) 초고주파 증폭 소자 공정',
        baseValueAdd: 180,
        marginNote: '극한 우주 환경에서 위성 두뇌와 통신 출력을 보장',
        inputs: []
      },
      {
        id: 'sp_optics',
        stage: 0,
        order: 2,
        category: 'material',
        company: 'Spectrolab · Schott · 쎄트렉아이',
        productName: '우주용 삼중접합 태양전지·광학경',
        valueAddActivity: '초고효율 GaAs 태양전지 셀 및 나노 정밀도 초저팽창 위성 망원경 반사경 연마',
        baseValueAdd: 150,
        marginNote: '위성 전력 공급과 서브미터급 지구관측 해상도의 원천',
        inputs: []
      },
      {
        id: 'sp_propellant',
        stage: 0,
        order: 3,
        category: 'material',
        company: 'Air Liquide · Linde',
        productName: '액체메탄 추진제·이온추진 가스',
        valueAddActivity: '재사용 로켓용 고순도 액체메탄/액체산소 및 위성 궤도 유지용 크립톤·크세논 정제',
        baseValueAdd: 90,
        marginNote: '발사 추력과 위성 수명(궤도 유지)을 좌우하는 추진 원료',
        inputs: []
      },

      // Stage 1
      {
        id: 'sp_engine',
        stage: 1,
        order: 0,
        category: 'hardware',
        company: 'SpaceX Raptor · 한화에어로스페이스',
        productName: '재사용 액체로켓 엔진·추진계',
        valueAddActivity: '3D 프린팅 초고압 연소실, 다회 재점화 터보펌프 및 추력편향 제어(TVC) 모듈 제작',
        baseValueAdd: 340,
        marginNote: '발사체 원가의 절반 이상을 차지하는 핵심 추진 하드웨어',
        inputs: [
          { from: 'sp_composite', share: 0.45, role: '초내열 합금·경량 탱크' },
          { from: 'sp_propellant', share: 0.65, role: '액체메탄·산화제 추진' }
        ]
      },
      {
        id: 'sp_avionics',
        stage: 1,
        order: 1,
        category: 'subsystem',
        company: 'Airbus · 한화시스템 · AP위성',
        productName: '위성 본체(Bus)·전력·이온추진계',
        valueAddActivity: '경량 구조체, 태양전지판, 비행컴퓨터, 자세제어(ADCS) 및 전기추진기를 위성 플랫폼으로 통합',
        baseValueAdd: 260,
        marginNote: '4대 우주 원천 요소가 결합된 표준 위성 플랫폼(Bus)',
        inputs: [
          { from: 'sp_composite', share: 0.55, role: '위성 경량 구조체' },
          { from: 'sp_radhard', share: 0.4, role: '내방사선 비행컴퓨터' },
          { from: 'sp_optics', share: 0.45, role: '고효율 태양전지판' },
          { from: 'sp_propellant', share: 0.35, role: '홀 이온추진 연료' }
        ]
      },
      {
        id: 'sp_payload',
        stage: 1,
        order: 2,
        category: 'subsystem',
        company: 'Starlink · L3Harris · 인텔리안테크',
        productName: '위상배열 통신·SAR/EO 광학 탑재체',
        valueAddActivity: '전자식 빔포밍 안테나, 위성간 광레이저 통신(ISL) 및 초고해상도 영상·레이더 센서 통합',
        baseValueAdd: 320,
        marginNote: '위성의 상업적 임무 성능을 결정하는 핵심 탑재체',
        inputs: [
          { from: 'sp_radhard', share: 0.6, role: 'GaN RF·신호처리 칩' },
          { from: 'sp_optics', share: 0.55, role: '정밀 광학·레이저 모듈' }
        ]
      },

      // Stage 2
      {
        id: 'sp_launch',
        stage: 2,
        order: 0,
        category: 'hardware',
        company: 'SpaceX Falcon 9 · Rocket Lab',
        productName: '재사용 로켓 발사·궤도 투입 서비스',
        valueAddActivity: '1단 로켓 수직착륙 회수·재정비 운용 및 다중 위성 동시 사출(Rideshare) 궤도 배치',
        baseValueAdd: 380,
        marginNote: '우주 접근 장벽을 낮춘 재사용 발사 운송 서비스',
        inputs: [{ from: 'sp_engine', share: 1.0, role: '재사용 로켓 추진계' }]
      },
      {
        id: 'sp_sat_assy',
        stage: 2,
        order: 1,
        category: 'subsystem',
        company: 'SpaceX · Airbus OneWeb · KAI',
        productName: '저궤도(LEO) 위성 완제품 (AIT)',
        valueAddActivity: '위성 본체(Bus)와 임무 탑재체를 결합하고 열진공·발사 진동·전자파 우주환경 인증 완료',
        baseValueAdd: 280,
        marginNote: '본체 플랫폼 + 임무 탑재체가 통합된 최종 위성체',
        inputs: [
          { from: 'sp_avionics', share: 1.0, role: '위성 본체(Bus) 플랫폼' },
          { from: 'sp_payload', share: 1.0, role: '통신·광학 임무 탑재체' }
        ]
      },

      // Stage 3
      {
        id: 'sp_network',
        stage: 3,
        order: 0,
        category: 'product',
        company: 'Starlink · Amazon Kuiper · 인텔리안테크',
        productName: '저궤도 군집위성·지상국·단말 통합망',
        valueAddActivity: '궤도 배치된 수천 기 위성, 레이저 라우팅, 지상 게이트웨이 및 평판 안테나 단말의 실시간 통합',
        baseValueAdd: 420,
        marginNote: '위성 제조와 발사 운송이 결합해 작동하는 글로벌 우주 인프라',
        inputs: [
          { from: 'sp_launch', share: 1.0, role: '저궤도(LEO) 정밀 투입' },
          { from: 'sp_sat_assy', share: 1.0, role: '양산 저궤도 위성체' }
        ]
      },

      // Stage 4
      {
        id: 'sp_saas',
        stage: 4,
        order: 0,
        category: 'service',
        company: 'Starlink · Planet Labs · Palantir',
        productName: '글로벌 위성통신·AI 지구관측 SaaS',
        valueAddActivity: '항공·해상 초고속 인터넷, 스마트폰 직결(D2D), 국방·농업·금융용 실시간 위성영상 AI 분석 구독',
        baseValueAdd: 950,
        marginNote: '하드웨어 인프라 위에서 반복 매출이 발생하는 최고 부가가치 영역',
        inputs: [{ from: 'sp_network', share: 1.0, role: '글로벌 군집위성 네트워크' }]
      }
    ]
  },

  beverage: {
    id: 'beverage',
    name: '우유 · 기능성 음료 시장',
    shortName: '우유·음료',
    icon: '🥛',
    unitLabel: '원 / 1L (프리미엄 기능성 RTD 기준)',
    currency: '₩',
    tagline: '원유·기능성 원료·무균 패키징·콜드체인이 결합해 고부가가치 음료와 소비 경험으로 진화하는 구조',
    description:
      '목장 원유, 단백질·유산균·원두 등 기능성 원료, 친환경 멸균 패키징 소재가 각각 가공된 뒤 3단계 무균(Aseptic) 충진 공정에서 하나의 음료로 조합되고, 콜드체인 물류·브랜드 자산과 리테일·카페 채널을 거치며 부가가치가 극대화됩니다.',
    stages: [
      { id: 0, title: '1단계 · 농축산/기초 원료', subtitle: 'Raw Milk & Base Inputs' },
      { id: 1, title: '2단계 · 정제/배합/용기', subtitle: 'Processing & Packaging' },
      { id: 2, title: '3단계 · 무균 조합/물류패키지', subtitle: '1차 조합 (RTD Filling)' },
      { id: 3, title: '4단계 · 브랜드·신선공급 통합', subtitle: '최종 조합 (Brand & Supply)' },
      { id: 4, title: '5단계 · 리테일·카페·구독', subtitle: 'Retail, Cafe & D2C' }
    ],
    scenarios: [
      {
        id: 'baseline',
        name: '기본 (기능성 유음료 1L)',
        desc: '원유 가공·기능성 배합·무균 패키징·콜드체인이 결합된 프리미엄 음료 기준',
        overrides: {}
      },
      {
        id: 'raw_milk_hike',
        name: '원유가 급등 (밀크플레이션)',
        desc: '사료비·원유 기본가 상승(+35%)이 유가공과 최종 소비자가로 연쇄 전이',
        overrides: {
          bv_feed_farm: { shockPct: 35 },
          bv_dairy_proc: { shockPct: 15 }
        }
      },
      {
        id: 'aseptic_pb',
        name: '상온 멸균우유·PB 확산',
        desc: '수입 멸균팩·자체브랜드(PB) 확대로 콜드체인(-50%) 및 브랜드 마진(-35%) 절감',
        overrides: {
          bv_cold_net: { valueAddPct: -50 },
          bv_brand_supply: { valueAddPct: -35 }
        }
      },
      {
        id: 'protein_zero_boom',
        name: '고단백·제로슈거 프리미엄화',
        desc: '단순 흰우유에서 고단백·락토프리·기능성 배합(+70%)과 브랜드(+40%) 중심으로 고부가화',
        overrides: {
          bv_formula: { valueAddPct: 70 },
          bv_brand_supply: { valueAddPct: 40 }
        }
      }
    ],
    nodes: [
      // Stage 0
      {
        id: 'bv_feed_farm',
        stage: 0,
        order: 0,
        category: 'material',
        company: '국내 낙농가 · 낙농진흥회',
        productName: '1A등급 원유 (Raw Milk)',
        valueAddActivity: '사료 급여, 위생 착유 및 4℃ 이하 목장 냉각 탱크 보관 (원유 기본 수매가)',
        baseValueAdd: 1050,
        marginNote: '유음료 원가의 기초이자 사료비·원유연동제 영향을 직접 받는 단계',
        inputs: []
      },
      {
        id: 'bv_func_ing',
        stage: 0,
        order: 1,
        category: 'material',
        company: 'CJ제일제당 · DSM · 글로벌 원두',
        productName: '단백질·유산균·대체당·원두 원료',
        valueAddActivity: '분리유청단백(WPI), 프로바이오틱스 균주, 알룰로스 대체당 및 스페셜티 원두 확보',
        baseValueAdd: 420,
        marginNote: '흰우유를 고마진 기능성·RTD 음료로 전환시키는 차별화 원료',
        inputs: []
      },
      {
        id: 'bv_pack_mat',
        stage: 0,
        order: 2,
        category: 'material',
        company: '한솔제지 · 롯데케미칼 · Tetra Pak',
        productName: '멸균팩 원지·rPET 레진·차단필름',
        valueAddActivity: 'FSC 인증 펄프 보드, 산소·빛 차단 알루미늄 호일 및 재생 PET 수지 공급',
        baseValueAdd: 230,
        marginNote: '유통기한 연장과 ESG 친환경 규제를 좌우하는 포장 원소재',
        inputs: []
      },
      {
        id: 'bv_cold_tech',
        stage: 0,
        order: 3,
        category: 'software',
        company: '냉동설비 · 유통 수요예측 IT',
        productName: '저온 냉장 인프라·AI 수요예측',
        valueAddActivity: '물류센터 냉동 에너지 인프라 및 유통기한 기반 발주 최적화 소프트웨어',
        baseValueAdd: 180,
        marginNote: '신선식품 폐기율(로스율)을 낮추는 콜드체인 기반 기술',
        inputs: []
      },

      // Stage 1
      {
        id: 'bv_dairy_proc',
        stage: 1,
        order: 0,
        category: 'hardware',
        company: '서울우유 · 매일유업 · 남양유업',
        productName: '살균·락토프리·유성분 분획 원유',
        valueAddActivity: '원유 집유 검사, 초고온/저온 살균, 유당 분해(락토프리) 및 지방·단백질 표준화',
        baseValueAdd: 380,
        marginNote: '안전성과 소화 편의성을 더하는 핵심 유가공 공정',
        inputs: [{ from: 'bv_feed_farm', share: 1.0, role: '1A등급 원유 집유' }]
      },
      {
        id: 'bv_formula',
        stage: 1,
        order: 1,
        category: 'software',
        company: 'hy(한국야쿠르트) · 매일헬스 · 동서',
        productName: '기능성 배합액·발효 스타터·추출액',
        valueAddActivity: '고단백 침전 방지 배합 R&D, 특허 유산균 발효, 제로슈거 맛 밸런스 및 에스프레소 추출',
        baseValueAdd: 460,
        marginNote: '제품 차별화와 높은 마진을 만드는 레시피·배합 지식재산',
        inputs: [{ from: 'bv_func_ing', share: 1.0, role: '단백질·균주·대체당' }]
      },
      {
        id: 'bv_aseptic_pkg',
        stage: 1,
        order: 2,
        category: 'hardware',
        company: '테트라팩 · 동원시스템즈 · 삼양패키징',
        productName: '무균(Aseptic) 멸균팩·rPET 용기',
        valueAddActivity: '고속 성형, 무균 살균 코팅, 그립감·캡 설계 및 브랜드 디자인 인쇄',
        baseValueAdd: 290,
        marginNote: '상온 보관 가능성과 진열 매대 주목도를 결정하는 패키징',
        inputs: [{ from: 'bv_pack_mat', share: 1.0, role: '멸균 원지·rPET 수지' }]
      },
      {
        id: 'bv_cold_net',
        stage: 1,
        order: 3,
        category: 'hardware',
        company: 'CJ대한통운 · 롯데글로벌로지스',
        productName: '0~5℃ 전국 콜드체인 물류망',
        valueAddActivity: '지역별 저온 허브 운영, 실시간 온도 모니터링 탑차 배송 및 반품·재고 관리',
        baseValueAdd: 260,
        marginNote: '신선 유음료의 전국 익일·새벽 공급을 지탱하는 물리 네트워크',
        inputs: [{ from: 'bv_cold_tech', share: 1.0, role: '냉장 인프라·수요예측' }]
      },

      // Stage 2
      {
        id: 'bv_rtd_mfg',
        stage: 2,
        order: 0,
        category: 'subsystem',
        company: '매일유업 · 서울우유 · 빙그레 · 롯데칠성',
        productName: '기능성 유음료·RTD 완제품 충진',
        valueAddActivity: '가공 원유·기능성 배합액·무균 용기를 고속 아셉틱 설비에서 무균 조합 충진 및 미생물 품질 검증',
        baseValueAdd: 550,
        marginNote: '원유 + 기능성 배합 + 무균 패키징이 하나로 결합되는 핵심 제조 허브',
        inputs: [
          { from: 'bv_dairy_proc', share: 1.0, role: '살균·락토프리 원유' },
          { from: 'bv_formula', share: 1.0, role: '고단백·발효·향미 배합' },
          { from: 'bv_aseptic_pkg', share: 1.0, role: '무균 멸균팩·PET 용기' }
        ]
      },
      {
        id: 'bv_channel_pkg',
        stage: 2,
        order: 1,
        category: 'hardware',
        company: '신선 풀필먼트 · 대리점 네트워크',
        productName: '채널별 신선 소분·콜드체인 공급망',
        valueAddActivity: '편의점·마트·카페 B2B 맞춤형 다빈도 소량 피킹 및 저온 적시 납품',
        baseValueAdd: 240,
        marginNote: '유통기한이 짧은 신선 음료의 회전율을 극대화하는 공급 역량',
        inputs: [{ from: 'bv_cold_net', share: 1.0, role: '전국 콜드체인 배송' }]
      },

      // Stage 3
      {
        id: 'bv_brand_supply',
        stage: 3,
        order: 0,
        category: 'product',
        company: '매일유업(셀렉스) · 빙그레 · 서울우유',
        productName: '프리미엄 브랜드 음료·전국 신선 공급',
        valueAddActivity: '완제품에 브랜드 신뢰도·건강 기능성 포지셔닝과 콜드체인 적시 공급 역량을 통합해 시장 출시',
        baseValueAdd: 480,
        marginNote: '제조 완제품과 신선 물류·브랜드 파워가 결합된 출고 상품',
        inputs: [
          { from: 'bv_rtd_mfg', share: 1.0, role: '무균 충진 RTD 완제품' },
          { from: 'bv_channel_pkg', share: 1.0, role: '채널별 신선 공급망' }
        ]
      },

      // Stage 4
      {
        id: 'bv_retail',
        stage: 4,
        order: 0,
        category: 'service',
        company: 'CU/GS25 · 쿠팡 로켓프레시 · 스타벅스 · hy',
        productName: '편의점·새벽배송·카페·정기구독 소비',
        valueAddActivity: '24시간 냉장 매대 편의성, 새벽배송 라스트마일, 카페 라떼 제조 및 방문 정기구독 서비스화',
        baseValueAdd: 960,
        marginNote: '최종 소비자 접점(리테일·푸드서비스)에서 실현되는 마진 및 경험 가치',
        inputs: [{ from: 'bv_brand_supply', share: 1.0, role: '브랜드 음료 채널 입고' }]
      }
    ]
  },

  construction: {
    id: 'construction',
    name: '건설 · 건자재 · 스마트빌딩',
    shortName: '건설·건자재',
    icon: '🏗️',
    unitLabel: '만원 / 평(3.3㎡ 기준)',
    currency: '₩',
    tagline: '시멘트(한일시멘트)·레미콘/PC(아주산업)·실리콘/유리/단열재(KCC)가 친환경 스마트 건축물로 조합되는 체인',
    description:
      '석회석·골재·철스크랩·화학원료가 한일시멘트의 시멘트·레미탈, 현대제철의 철근, KCC의 로이유리·단열재·실리콘·도료로 가공된 뒤, 아주산업의 레미콘·PHC 파일과 고단열 창호·외장 패키지로 1차 조합되어 종합건설 시공과 스마트 빌딩 운영으로 완성됩니다. (수치는 평당 만원 단위)',
    stages: [
      { id: 0, title: '1단계 · 천연광물/화학원료', subtitle: 'Minerals, Chem & BIM' },
      { id: 1, title: '2단계 · 핵심 기초 건자재', subtitle: 'Cement, Steel & KCC Materials' },
      { id: 2, title: '3단계 · 복합 건자재 조합', subtitle: '1차 조합 (Ready-Mix & Envelope)' },
      { id: 3, title: '4단계 · 종합건설 시공', subtitle: '최종 조합 (Smart Building EPC)' },
      { id: 4, title: '5단계 · 빌딩 운영/자산가치', subtitle: 'Smart FM & Asset Value' }
    ],
    scenarios: [
      {
        id: 'baseline',
        name: '기본 (친환경 스마트 건축)',
        desc: '시멘트·레미콘·고단열 건자재와 종합건설이 균형 결합된 평당 표준 가치 구조',
        overrides: {}
      },
      {
        id: 'cement_energy_shock',
        name: '유연탄·전력비 급등',
        desc: '시멘트 소성 에너지 원가 충격(+45%)이 레미콘과 최종 건축비로 연쇄 전이',
        overrides: {
          cn_cement: { shockPct: 45 },
          cn_readymix: { shockPct: 20 }
        }
      },
      {
        id: 'zeb_green_mandate',
        name: '제로에너지(ZEB) 의무화',
        desc: '친환경 건축 규제 강화로 KCC 로이유리·단열재·실리콘(+40%) 및 시스템 창호(+50%) 고부가화',
        overrides: {
          cn_kcc_mat: { valueAddPct: 40 },
          cn_envelope_sys: { valueAddPct: 50 }
        }
      },
      {
        id: 'modular_pc_boom',
        name: '프리캐스트(PC)·모듈러 확산',
        desc: '공장 제작 콘크리트(PC)·PHC 파일 부가가치(+35%) 확대 및 현장 시공 원가(-20%) 절감',
        overrides: {
          cn_readymix: { valueAddPct: 35 },
          cn_epc: { valueAddPct: -20 }
        }
      }
    ],
    nodes: [
      // Stage 0
      {
        id: 'cn_limestone',
        stage: 0,
        order: 0,
        category: 'material',
        company: '국내 석회석 광산 · 골재 채취사',
        productName: '석회석·점토·규사·모래/골재',
        valueAddActivity: '시멘트용 고품위 석회석 채굴, 유리용 규사 정제 및 레미콘용 세척 모래·쇄석 골재 생산',
        baseValueAdd: 65,
        marginNote: '시멘트·레미콘·판유리 모든 기초 건자재의 물리적 출발점',
        inputs: []
      },
      {
        id: 'cn_iron_ore',
        stage: 0,
        order: 1,
        category: 'material',
        company: '글로벌 철광석 · 국내 철스크랩',
        productName: '철광석·재활용 철스크랩',
        valueAddActivity: '고로·전기로 제강용 철원 확보 및 저탄소 철스크랩 선별 공급',
        baseValueAdd: 55,
        marginNote: '건축물 내진 골조를 지탱하는 철강 원재료',
        inputs: []
      },
      {
        id: 'cn_petrochem',
        stage: 0,
        order: 2,
        category: 'material',
        company: 'LG화학 · 글로벌 실리콘 메탈',
        productName: '실리콘 메탈·PVC·우레탄·혼화제 원료',
        valueAddActivity: '고기능 실리콘 단량체, 창호용 PVC 수지, 단열 폼 원료 및 콘크리트 화학 혼화제 원료 정제',
        baseValueAdd: 45,
        marginNote: '단열·방수·내후성과 콘크리트 작업성을 결정하는 정밀화학 원료',
        inputs: []
      },
      {
        id: 'cn_bim_design',
        stage: 0,
        order: 3,
        category: 'software',
        company: '건축설계사무소 · BIM 플랫폼',
        productName: '3D BIM 설계·제로에너지(ZEB) 해석',
        valueAddActivity: '디지털 트윈 기반 구조·열교·일조 시뮬레이션 및 친환경 건축 엔지니어링 설계',
        baseValueAdd: 35,
        marginNote: '시공 오차 축소와 에너지 효율 최적화를 이끄는 설계 지능',
        inputs: []
      },

      // Stage 1
      {
        id: 'cn_cement',
        stage: 1,
        order: 0,
        category: 'hardware',
        company: '한일시멘트 · 아세아시멘트 · 삼표시멘트',
        productName: '포틀랜드 시멘트 · 드라이모르타르(레미탈)',
        valueAddActivity: '1,450℃ 킬른 소성·분쇄, 순환자원 연료 대체 및 초고강도·저탄소 시멘트·레미탈 대량 생산',
        baseValueAdd: 75,
        marginNote: '한일시멘트가 선도하는 기초 토목·건축 핵심 결합재',
        inputs: [{ from: 'cn_limestone', share: 0.55, role: '석회석·점토 소성 원료' }]
      },
      {
        id: 'cn_rebar',
        stage: 1,
        order: 1,
        category: 'hardware',
        company: '현대제철 · 동국제강',
        productName: '고장력 철근 · 내진 H형강',
        valueAddActivity: '전기로 제강 및 정밀 압연으로 내진 성능과 고인장 강도를 갖춘 건축 골조용 철강재 제조',
        baseValueAdd: 70,
        marginNote: '초고층·대형 건축물의 구조 안전을 책임지는 핵심 골조재',
        inputs: [{ from: 'cn_iron_ore', share: 1.0, role: '철스크랩·철광석' }]
      },
      {
        id: 'cn_kcc_mat',
        stage: 1,
        order: 2,
        category: 'subsystem',
        company: 'KCC · KCC글라스',
        productName: '실리콘 · 건축도료 · 로이유리 · 불연단열재',
        valueAddActivity: '고단열 로이(Low-E) 코팅 판유리, 불연 그라스울·석고보드, 친환경 건축도료 및 고내후 실리콘 제조',
        baseValueAdd: 95,
        marginNote: 'KCC의 수직계열화 기술력이 집약된 고부가 종합 건자재 포트폴리오',
        inputs: [
          { from: 'cn_limestone', share: 0.2, role: '고순도 규사·석고 원료' },
          { from: 'cn_petrochem', share: 0.75, role: '실리콘·도료·단열 수지' }
        ]
      },

      // Stage 2
      {
        id: 'cn_readymix',
        stage: 2,
        order: 0,
        category: 'subsystem',
        company: '아주산업 · 유진기업',
        productName: '레미콘(생콘크리트) · PHC 파일 · PC 부재',
        valueAddActivity: '시멘트·골재·고성능 혼화제를 현장 강도·기후에 맞춰 정밀 배합해 90분 내 적시 타설 및 고강도 파일·PC 부재 양산',
        baseValueAdd: 85,
        marginNote: '아주산업이 강점을 가진 시멘트+골재+혼화제 3요소 융합 복합 건자재',
        inputs: [
          { from: 'cn_cement', share: 1.0, role: '시멘트·레미탈 공급' },
          { from: 'cn_limestone', share: 0.25, role: '세척 모래·쇄석 골재' },
          { from: 'cn_petrochem', share: 0.25, role: '고성능 감수제·혼화제' }
        ]
      },
      {
        id: 'cn_envelope_sys',
        stage: 2,
        order: 1,
        category: 'subsystem',
        company: 'KCC · LX하우시스 · KCC글라스',
        productName: 'ZEB 고단열 시스템 창호 · 외장/마감 패키지',
        valueAddActivity: '로이 복층유리, 고기밀 창호 프레임, 불연 단열재, 실리콘 실링 및 친환경 도장을 건물 외피 패키지로 통합',
        baseValueAdd: 90,
        marginNote: '제로에너지(ZEB) 기준 충족과 건물 쾌적성을 결정하는 외피·마감 솔루션',
        inputs: [
          { from: 'cn_kcc_mat', share: 1.0, role: '로이유리·단열재·실리콘·도료' },
          { from: 'cn_bim_design', share: 0.25, role: '열교·에너지 성능 설계' }
        ]
      },

      // Stage 3
      {
        id: 'cn_epc',
        stage: 3,
        order: 0,
        category: 'product',
        company: '현대건설 · 삼성물산 · DL이앤씨',
        productName: '친환경 스마트 빌딩 · 하이엔드 주거 완공',
        valueAddActivity: '레미콘/PC 기초, 내진 철강 골조, KCC 고단열 외장·마감과 BIM 공정관리를 대규모 현장에서 최종 통합 시공',
        baseValueAdd: 195,
        marginNote: '4대 핵심 건자재·설계 요소가 하나의 건축물로 완성되는 최종 조합 단계',
        inputs: [
          { from: 'cn_readymix', share: 1.0, role: '레미콘 타설·PHC 파일·PC' },
          { from: 'cn_rebar', share: 1.0, role: '내진 철근·H형강 골조' },
          { from: 'cn_envelope_sys', share: 1.0, role: '고단열 창호·외장·마감재' },
          { from: 'cn_bim_design', share: 0.75, role: '3D BIM 시공·감리 설계' }
        ]
      },

      // Stage 4
      {
        id: 'cn_smart_ops',
        stage: 4,
        order: 0,
        category: 'service',
        company: '에스원 · SK리츠 · 스마트 BEMS',
        productName: '스마트 빌딩 FM · 보안 · 부동산 자산 운용',
        valueAddActivity: 'AI 빌딩에너지관리(BEMS), 통합 보안·시설 유지관리(FM) 및 프라임 리츠(REITs) 임대 수익화',
        baseValueAdd: 210,
        marginNote: '준공 이후 수십 년간 에너지 절감과 임대·자산 가치 상승을 창출',
        inputs: [{ from: 'cn_epc', share: 1.0, role: '완공 친환경 스마트 빌딩' }]
      }
    ]
  }
};

window.CATEGORY_META = {
  material: { label: '원재료·소재', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)' },
  semiconductor: { label: '반도체·연산', color: '#a78bfa', bg: 'rgba(167, 139, 250, 0.15)' },
  hardware: { label: '핵심 부품·모듈', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)' },
  software: { label: 'AI · 소프트웨어', color: '#34d399', bg: 'rgba(52, 211, 153, 0.15)' },
  subsystem: { label: '통합 서브시스템 (조합)', color: '#fb7185', bg: 'rgba(251, 113, 133, 0.16)' },
  product: { label: '최종 완제품 (OEM)', color: '#60a5fa', bg: 'rgba(96, 165, 250, 0.18)' },
  service: { label: '솔루션 · 플랫폼', color: '#c084fc', bg: 'rgba(192, 132, 252, 0.18)' }
};

/**
 * 인더스트리별 밸류체인 참여 기업 밸류에이션 리스트 (참고용 컨센서스/추정치)
 * - per: 주가수익비율 (배), 적자/비상장 시 null
 * - 주당 이익률(Earnings Yield, E/P): 100 / per (%) 자동 계산
 * - eps: 주당순이익 (통화 표기 포함)
 * - opm: 영업이익률 (%)
 */
window.COMPANY_VALUATIONS = {
  humanoid: [
    { name: 'MP Materials', ticker: 'MP', market: 'NYSE', nodeId: 'hm_rare_earth', per: 48.2, eps: '$0.42', opm: 11.5 },
    { name: 'POSCO홀딩스', ticker: '005490.KS', market: 'KRX', nodeId: 'hm_rare_earth', per: 14.2, eps: '₩21,800', opm: 4.8 },
    { name: '에코프로비엠', ticker: '247540.KQ', market: 'KOSDAQ', nodeId: 'hm_battery_mat', per: 64.5, eps: '₩1,920', opm: 5.2 },
    { name: 'TSMC', ticker: 'TSM', market: 'NYSE', nodeId: 'hm_silicon', per: 24.8, eps: '$8.45', opm: 46.5 },
    { name: 'Harmonic Drive', ticker: '6324.T', market: 'TSE', nodeId: 'hm_actuator', per: 58.4, eps: '¥68', opm: 9.4 },
    { name: 'SBB테크', ticker: '389500.KQ', market: 'KOSDAQ', nodeId: 'hm_actuator', per: null, eps: '-₩410', opm: -6.2, status: '성장적자' },
    { name: 'LG에너지솔루션', ticker: '373220.KS', market: 'KRX', nodeId: 'hm_battery_pack', per: 42.6, eps: '₩8,650', opm: 6.4 },
    { name: '에이딘로보틱스', ticker: '비상장', market: 'Private', nodeId: 'hm_sensor_pack', per: null, eps: 'N/A', opm: null, status: '비상장' },
    { name: 'NVIDIA', ticker: 'NVDA', market: 'NASDAQ', nodeId: 'hm_edge_soc', per: 36.2, eps: '$3.85', opm: 61.8 },
    { name: 'Figure AI', ticker: '비상장', market: 'Private', nodeId: 'hm_ai_os', per: null, eps: 'N/A', opm: null, status: '비상장' },
    { name: '레인보우로보틱스', ticker: '277810.KQ', market: 'KOSDAQ', nodeId: 'hm_joint_sys', per: 145.0, eps: '₩1,420', opm: 7.5 },
    { name: '현대위아', ticker: '011210.KS', market: 'KRX', nodeId: 'hm_chassis_power', per: 8.6, eps: '₩6,150', opm: 3.4 },
    { name: 'Tesla', ticker: 'TSLA', market: 'NASDAQ', nodeId: 'hm_oem', per: 82.4, eps: '$3.40', opm: 9.2 },
    { name: '현대자동차', ticker: '005380.KS', market: 'KRX', nodeId: 'hm_raas', per: 5.4, eps: '₩44,200', opm: 8.9 }
  ],
  ai_semi: [
    { name: '신에츠화학', ticker: '4063.T', market: 'TSE', nodeId: 'ai_wafer', per: 19.6, eps: '¥298', opm: 30.2 },
    { name: 'ASML', ticker: 'ASML', market: 'NASDAQ', nodeId: 'ai_euv', per: 33.8, eps: '$24.60', opm: 32.4 },
    { name: 'Synopsys', ticker: 'SNPS', market: 'NASDAQ', nodeId: 'ai_eda', per: 38.5, eps: '$14.10', opm: 36.8 },
    { name: 'Coherent', ticker: 'COHR', market: 'NYSE', nodeId: 'ai_net_mat', per: 28.4, eps: '$3.15', opm: 16.5 },
    { name: 'TSMC', ticker: 'TSM', market: 'NYSE', nodeId: 'ai_foundry', per: 24.8, eps: '$8.45', opm: 46.5 },
    { name: 'SK하이닉스', ticker: '000660.KS', market: 'KRX', nodeId: 'ai_hbm', per: 8.2, eps: '₩26,400', opm: 34.2 },
    { name: 'Broadcom', ticker: 'AVGO', market: 'NASDAQ', nodeId: 'ai_network', per: 34.1, eps: '$6.25', opm: 52.4 },
    { name: 'Vertiv', ticker: 'VRT', market: 'NYSE', nodeId: 'ai_cooling', per: 32.5, eps: '$3.48', opm: 19.1 },
    { name: 'NVIDIA', ticker: 'NVDA', market: 'NASDAQ', nodeId: 'ai_gpu_pkg', per: 36.2, eps: '$3.85', opm: 61.8 },
    { name: 'Amphenol', ticker: 'APH', market: 'NYSE', nodeId: 'ai_infra_kit', per: 31.4, eps: '$2.28', opm: 21.6 },
    { name: 'Foxconn (홍하이)', ticker: '2317.TW', market: 'TWSE', nodeId: 'ai_server_rack', per: 15.8, eps: 'NT$12.4', opm: 3.1 },
    { name: 'Microsoft', ticker: 'MSFT', market: 'NASDAQ', nodeId: 'ai_cloud', per: 31.6, eps: '$13.90', opm: 44.8 }
  ],
  ev_auto: [
    { name: '포스코퓨처엠', ticker: '003670.KS', market: 'KRX', nodeId: 'ev_lithium', per: 58.2, eps: '₩2,850', opm: 4.1 },
    { name: 'Infineon', ticker: 'IFX.DE', market: 'XETRA', nodeId: 'ev_sic', per: 21.4, eps: '€1.68', opm: 19.5 },
    { name: '현대제철', ticker: '004020.KS', market: 'KRX', nodeId: 'ev_steel', per: 7.4, eps: '₩3,920', opm: 3.8 },
    { name: 'LG에너지솔루션', ticker: '373220.KS', market: 'KRX', nodeId: 'ev_cell', per: 42.6, eps: '₩8,650', opm: 6.4 },
    { name: 'CATL', ticker: '300750.SZ', market: 'SZSE', nodeId: 'ev_cell', per: 18.5, eps: '¥13.20', opm: 14.8 },
    { name: '현대모비스', ticker: '012330.KS', market: 'KRX', nodeId: 'ev_inverter', per: 6.8, eps: '₩38,500', opm: 5.4 },
    { name: 'LG이노텍', ticker: '011070.KS', market: 'KRX', nodeId: 'ev_sensor_ecu', per: 9.2, eps: '₩22,400', opm: 4.9 },
    { name: 'HL만도', ticker: '204320.KS', market: 'KRX', nodeId: 'ev_body_part', per: 9.8, eps: '₩4,180', opm: 4.6 },
    { name: 'BYD', ticker: '1211.HK', market: 'HKEX', nodeId: 'ev_power_sys', per: 19.2, eps: 'HK$14.8', opm: 6.9 },
    { name: 'Tesla', ticker: 'TSLA', market: 'NASDAQ', nodeId: 'ev_oem', per: 82.4, eps: '$3.40', opm: 9.2 },
    { name: 'Alphabet (Waymo)', ticker: 'GOOGL', market: 'NASDAQ', nodeId: 'ev_mobility', per: 21.8, eps: '$8.65', opm: 32.1 }
  ],
  biopharma: [
    { name: 'Illumina', ticker: 'ILMN', market: 'NASDAQ', nodeId: 'bio_ai_target', per: 31.2, eps: '$4.35', opm: 18.4 },
    { name: 'Danaher (Cytiva)', ticker: 'DHR', market: 'NYSE', nodeId: 'bio_media', per: 28.6, eps: '$8.20', opm: 27.2 },
    { name: 'Merck KGaA', ticker: 'MRK.DE', market: 'XETRA', nodeId: 'bio_media', per: 18.9, eps: '€8.45', opm: 20.8 },
    { name: '삼성바이오로직스', ticker: '207940.KS', market: 'KRX', nodeId: 'bio_mab', per: 54.8, eps: '₩17,600', opm: 31.4 },
    { name: 'Lonza', ticker: 'LONN.SW', market: 'SIX', nodeId: 'bio_mab', per: 36.4, eps: 'CHF 14.9', opm: 22.1 },
    { name: '리가켐바이오', ticker: '141080.KQ', market: 'KOSDAQ', nodeId: 'bio_linker', per: 74.5, eps: '₩1,480', opm: 19.2 },
    { name: 'WuXi XDC', ticker: '2268.HK', market: 'HKEX', nodeId: 'bio_cdmo', per: 29.4, eps: 'HK$1.15', opm: 28.6 },
    { name: 'Daiichi Sankyo', ticker: '4568.T', market: 'TSE', nodeId: 'bio_clinical', per: 34.2, eps: '¥148', opm: 16.9 },
    { name: 'AstraZeneca', ticker: 'AZN', market: 'NASDAQ', nodeId: 'bio_clinical', per: 17.8, eps: '$4.22', opm: 31.5 }
  ],
  aerospace: [
    { name: 'Toray', ticker: '3402.T', market: 'TSE', nodeId: 'sp_composite', per: 16.4, eps: '¥58', opm: 5.9 },
    { name: '한국카본', ticker: '017960.KS', market: 'KRX', nodeId: 'sp_composite', per: 15.2, eps: '₩840', opm: 8.2 },
    { name: 'Microchip Tech', ticker: 'MCHP', market: 'NASDAQ', nodeId: 'sp_radhard', per: 27.5, eps: '$2.45', opm: 26.4 },
    { name: '쎄트렉아이', ticker: '099320.KQ', market: 'KOSDAQ', nodeId: 'sp_optics', per: 46.8, eps: '₩1,050', opm: 7.4 },
    { name: 'Air Liquide', ticker: 'AI.PA', market: 'EURONEXT', nodeId: 'sp_propellant', per: 24.6, eps: '€6.85', opm: 19.8 },
    { name: '한화에어로스페이스', ticker: '012450.KS', market: 'KRX', nodeId: 'sp_engine', per: 19.4, eps: '₩21,500', opm: 12.6 },
    { name: '한화시스템', ticker: '272210.KS', market: 'KRX', nodeId: 'sp_avionics', per: 26.8, eps: '₩980', opm: 7.8 },
    { name: '인텔리안테크', ticker: '189300.KQ', market: 'KOSDAQ', nodeId: 'sp_payload', per: 39.2, eps: '₩1,620', opm: 8.5 },
    { name: 'Rocket Lab', ticker: 'RKLB', market: 'NASDAQ', nodeId: 'sp_launch', per: null, eps: '-$0.28', opm: -14.2, status: '성장적자' },
    { name: '한국항공우주 (KAI)', ticker: '047810.KS', market: 'KRX', nodeId: 'sp_sat_assy', per: 21.6, eps: '₩2,940', opm: 7.2 },
    { name: 'SpaceX (Starlink)', ticker: '비상장', market: 'Private', nodeId: 'sp_network', per: null, eps: 'N/A', opm: null, status: '비상장' },
    { name: 'Planet Labs', ticker: 'PL', market: 'NYSE', nodeId: 'sp_saas', per: null, eps: '-$0.22', opm: -18.5, status: '성장적자' }
  ],
  beverage: [
    { name: 'CJ제일제당', ticker: '097950.KS', market: 'KRX', nodeId: 'bv_func_ing', per: 11.4, eps: '₩26,800', opm: 5.6 },
    { name: '한솔제지', ticker: '213500.KS', market: 'KRX', nodeId: 'bv_pack_mat', per: 8.8, eps: '₩1,120', opm: 3.9 },
    { name: '서울우유', ticker: '협동조합', market: 'Co-op', nodeId: 'bv_dairy_proc', per: null, eps: 'N/A', opm: 2.8, status: '비상장' },
    { name: '남양유업', ticker: '003920.KS', market: 'KRX', nodeId: 'bv_dairy_proc', per: 24.5, eps: '₩2,420', opm: 2.1 },
    { name: '동서', ticker: '026960.KS', market: 'KRX', nodeId: 'bv_formula', per: 13.6, eps: '₩1,640', opm: 8.4 },
    { name: '동원시스템즈', ticker: '014820.KS', market: 'KRX', nodeId: 'bv_aseptic_pkg', per: 14.2, eps: '₩3,150', opm: 6.7 },
    { name: '삼양패키징', ticker: '272550.KS', market: 'KRX', nodeId: 'bv_aseptic_pkg', per: 12.1, eps: '₩1,380', opm: 7.4 },
    { name: 'CJ대한통운', ticker: '000120.KS', market: 'KRX', nodeId: 'bv_cold_net', per: 8.4, eps: '₩11,900', opm: 4.5 },
    { name: '매일유업', ticker: '267980.KQ', market: 'KOSDAQ', nodeId: 'bv_rtd_mfg', per: 6.9, eps: '₩5,680', opm: 4.9 },
    { name: '롯데칠성', ticker: '005300.KS', market: 'KRX', nodeId: 'bv_rtd_mfg', per: 9.5, eps: '₩13,400', opm: 5.8 },
    { name: '빙그레', ticker: '005180.KS', market: 'KRX', nodeId: 'bv_brand_supply', per: 7.8, eps: '₩11,600', opm: 9.2 },
    { name: 'BGF리테일 (CU)', ticker: '282330.KS', market: 'KRX', nodeId: 'bv_retail', per: 10.6, eps: '₩11,450', opm: 3.1 },
    { name: 'Starbucks', ticker: 'SBUX', market: 'NASDAQ', nodeId: 'bv_retail', per: 26.4, eps: '$3.55', opm: 15.2 }
  ],
  construction: [
    { name: 'LG화학', ticker: '051910.KS', market: 'KRX', nodeId: 'cn_petrochem', per: 24.5, eps: '₩12,400', opm: 4.8 },
    { name: '한일시멘트', ticker: '300720.KS', market: 'KRX', nodeId: 'cn_cement', per: 6.4, eps: '₩2,650', opm: 13.8 },
    { name: '아세아시멘트', ticker: '183190.KS', market: 'KRX', nodeId: 'cn_cement', per: 6.1, eps: '₩1,920', opm: 12.4 },
    { name: '삼표시멘트', ticker: '038500.KQ', market: 'KOSDAQ', nodeId: 'cn_cement', per: 8.2, eps: '₩410', opm: 10.6 },
    { name: '현대제철', ticker: '004020.KS', market: 'KRX', nodeId: 'cn_rebar', per: 7.4, eps: '₩3,920', opm: 3.8 },
    { name: 'KCC', ticker: '002380.KS', market: 'KRX', nodeId: 'cn_kcc_mat', per: 8.8, eps: '₩31,200', opm: 7.4 },
    { name: 'KCC글라스', ticker: '344820.KS', market: 'KRX', nodeId: 'cn_kcc_mat', per: 9.6, eps: '₩3,650', opm: 5.9 },
    { name: '아주산업', ticker: '비상장', market: 'Private', nodeId: 'cn_readymix', per: null, eps: 'N/A', opm: 7.2, status: '비상장' },
    { name: '유진기업', ticker: '023410.KQ', market: 'KOSDAQ', nodeId: 'cn_readymix', per: 8.5, eps: '₩480', opm: 4.6 },
    { name: 'LX하우시스', ticker: '108670.KS', market: 'KRX', nodeId: 'cn_envelope_sys', per: 7.9, eps: '₩4,250', opm: 3.9 },
    { name: '현대건설', ticker: '000720.KS', market: 'KRX', nodeId: 'cn_epc', per: 9.2, eps: '₩3,480', opm: 2.8 },
    { name: '삼성물산', ticker: '028260.KS', market: 'KRX', nodeId: 'cn_epc', per: 11.8, eps: '₩12,600', opm: 7.1 },
    { name: 'DL이앤씨', ticker: '375500.KS', market: 'KRX', nodeId: 'cn_epc', per: 7.1, eps: '₩5,120', opm: 4.2 },
    { name: '에스원', ticker: '012750.KS', market: 'KRX', nodeId: 'cn_smart_ops', per: 11.4, eps: '₩5,420', opm: 8.1 }
  ]
};

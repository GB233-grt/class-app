import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  Monitor,
  ShoppingBag,
  Users,
} from 'lucide-react';

const SECTIONS = [
  ['start', '开始使用'],
  ['student', '学生'],
  ['teacher', '教师'],
  ['admin', '管理员'],
  ['super-admin', '超级管理员'],
  ['terminal', '课代表终端'],
  ['help', '常见问题'],
];

const ROLE_CARDS = [
  { href: '#student', icon: ShoppingBag, title: '学生', text: '查看积分、成长记录并兑换商品' },
  { href: '#teacher', icon: GraduationCap, title: '教师', text: '课堂激励、班级事务与内容提交' },
  { href: '#admin', icon: Users, title: '管理员', text: '维护账号、商品和校园内容' },
  { href: '#terminal', icon: Monitor, title: '课代表终端', text: '登记当天科目和未交情况' },
];

export default function UsageGuidePage() {
  return (
    <main className="min-h-screen bg-ink-50 px-4 py-8 text-ink-700 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回登录
        </a>

        <header className="mt-5 overflow-hidden rounded-2xl bg-gradient-to-br from-ink-950 via-ink-900 to-brand-800 px-6 py-8 text-white shadow-soft sm:px-10 sm:py-10">
          <p className="flex items-center gap-2 text-sm font-medium text-brand-300">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            积分商城 · 帮助中心
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">功能使用指南</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/70 sm:text-base">
            按账号角色查看常用操作。实际菜单和可见数据由账号权限、所在区域及学校启用的功能决定。
            请只使用本人账号，并仅处理授权范围内的信息。
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-xs text-white/70">
            <a className="rounded-full border border-white/20 px-3 py-1.5 hover:bg-white/10" href="/docs/user-terms">
              平台用户协议
            </a>
            <a className="rounded-full border border-white/20 px-3 py-1.5 hover:bg-white/10" href="/docs/privacy-policy">
              隐私政策
            </a>
          </div>
        </header>

        <section aria-label="角色快捷入口" className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ROLE_CARDS.map(({ href, icon: Icon, title, text }) => (
            <a
              key={href}
              href={href}
              className="group rounded-xl border border-ink-100 bg-white p-4 shadow-soft transition-colors hover:border-brand-200 hover:bg-brand-50/50"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-3 block font-semibold text-ink-900 group-hover:text-brand-800">{title}</span>
              <span className="mt-1 block text-sm leading-5 text-ink-500">{text}</span>
            </a>
          ))}
        </section>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="rounded-xl border border-ink-100 bg-white p-5 shadow-soft lg:sticky lg:top-6">
            <h2 className="text-sm font-semibold text-ink-900">指南目录</h2>
            <nav aria-label="使用指南目录" className="mt-3">
              <ol className="space-y-1">
                {SECTIONS.map(([id, title]) => (
                  <li key={id}>
                    <a
                      className="block rounded-md px-2.5 py-1.5 text-sm text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
                      href={`#${id}`}
                    >
                      {title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className="rounded-xl border border-ink-100 bg-white px-5 py-7 shadow-soft sm:px-9 sm:py-9">
            <div className="space-y-10 text-[15px] leading-7 text-ink-700 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink-950 [&_h3]:mt-5 [&_h3]:font-semibold [&_h3]:text-ink-900 [&_li]:my-2 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
              <section id="start">
                <h2>开始使用</h2>
                <ol className="mt-3">
                  <li>由学校管理员为你创建账号并告知登录邮箱及初始密码；本平台没有公开注册入口。</li>
                  <li>登录后按账号角色进入对应首页。首次使用后请在个人设置中修改初始密码，并妥善保管账号。</li>
                  <li>如果忘记密码，可在登录页输入注册邮箱后使用“忘记密码”；若无法收取邮件，请联系学校管理员。</li>
                  <li>在公共设备使用完毕后退出登录。发现资料、积分或权限不正确时，暂停相关操作并联系负责老师。</li>
                </ol>
              </section>

              <section id="student">
                <h2>学生</h2>
                <h3>浏览与兑换商品</h3>
                <ol>
                  <li>打开“兑换商品”，查看商品详情、所需积分、库存和兑换数量。</li>
                  <li>确认商品与数量后提交兑换。请避免重复点击；成功后以兑换记录为准。</li>
                  <li>在“兑换记录”查看状态：实物商品按学校安排线下领取；数字商品按记录中的说明或链接获取。</li>
                  <li>如发现积分扣减、商品数量或领取状态异常，记录商品名称和大致时间后联系老师或管理员。</li>
                </ol>
                <h3>查看积分和成长</h3>
                <ul>
                  <li>“积分明细”记录积分变动时间、变动数量及原因；有疑问时请联系负责教师核对。</li>
                  <li>“我的成长”按自然周展示本人积分余额轨迹和近期变化摘要；没有记录时会显示空状态。</li>
                  <li>“排行榜”仅在学校开放时显示。排行榜不可用或未显示时，请以个人积分明细为准。</li>
                </ul>
                <h3>校园主题视频</h3>
                <p>
                  在个人设置中可自愿开启此功能，选择学校审核通过的视频并点击播放。该功能默认关闭，不会自动播放；
                  可随时关闭。播放时会连接外部视频服务，详情见
                  <a className="mx-1 text-brand-700 underline underline-offset-2" href="/docs/privacy-policy">隐私政策</a>。
                </p>
              </section>

              <section id="teacher">
                <h2>教师</h2>
                <h3>课堂积分激励</h3>
                <ul>
                  <li>在“课堂模式”进入全屏点名界面，名单按当前账号的授权范围加载；按需随机点名并进行积分操作，结束后退出全屏模式。</li>
                  <li>使用“学生加分”记录单个学生的积分变动，提交前核对学生身份、积分数量和原因。</li>
                  <li>使用“批量加分”导入表格后，先检查学生匹配、公式预览和错误提示，再确认提交。不要重复提交同一批记录。</li>
                </ul>
                <h3>兑换与作业情况</h3>
                <ul>
                  <li>在“兑换发放”查看待处理兑换，按实际发放情况更新状态；数字商品由系统按商品设置处理。</li>
                  <li>在“作业情况”选择日期，再选择某个科目，查看应交、已交、未交人数及未交名单。需要最新数据时点击“手动刷新”。</li>
                  <li>作业名单按该科目所属区域和终端提交时记录的应交名单计算；如名单有误，联系终端操作人员或管理员核对。</li>
                  <li>所有学生数据仅在本人获授权的区域内查看和处理。</li>
                </ul>
                <h3>校园内容与设置</h3>
                <ul>
                  <li>教师可提交校园宣传内容或视频资料；需经过管理员审核后才会发布或进入学生可选目录。</li>
                  <li>宣传内容请检查标题、正文、图片及跳转链接。请勿提交未经授权的第三方资料或学生个人信息。</li>
                  <li>“系统设置”中的排行榜选项按页面提示配置；变更前请确认与学校当前活动规则一致。</li>
                </ul>
              </section>

              <section id="admin">
                <h2>管理员</h2>
                <h3>用户与商品</h3>
                <ol>
                  <li>在用户管理中创建或维护账号，按学校流程核对姓名、邮箱、角色和区域。</li>
                  <li>在商品管理中维护名称、说明、积分价格、库存、上下架状态和有效时间；发布前检查学生端展示内容。</li>
                  <li>商品库存或兑换记录出现异常时，先查阅相关明细，再按管理权限进行更正并保留处理依据。</li>
                </ol>
                <h3>校园内容审核</h3>
                <ul>
                  <li>审核教师提交的启幕宣传页，检查内容是否准确、适宜，链接是否有效，再执行通过、驳回或发布操作。</li>
                  <li>审核校园视频的标题、来源和简介。仅启用适合校园观看且来源合规的内容；发现失效或不适宜内容时及时停用。</li>
                  <li>遵循最小权限原则处理学生和教师资料，不下载、传播或用于工作无关目的。</li>
                </ul>
              </section>

              <section id="super-admin">
                <h2>超级管理员</h2>
                <p>除管理员功能外，超级管理员还负责组织区域和专用终端的权限配置：</p>
                <ol>
                  <li>在“区域与权限”建立或维护校区、年级、班级等区域，并将教职工账号授权到实际负责的区域。</li>
                  <li>创建终端账号时绑定所属区域，并向指定课代表提供专用登录信息；终端账号不会进入学生积分或排行榜。</li>
                  <li>终端设备数量上限由系统设置控制。更换设备前，先核实原设备情况；需释放设备时清空该账号的设备登记，再在新设备登录。</li>
                  <li>离任或不再需要终端时，及时停用账号或调整区域授权，并核对关联设备记录。</li>
                </ol>
              </section>

              <section id="terminal">
                <h2>课代表终端</h2>
                <div className="mt-4 rounded-lg border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-900">
                  终端仅用于本区域当天的科目登记。登录后如遇设备上限提示，请联系超级管理员解绑旧设备，不要借用其他人员账号。
                </div>
                <ol className="mt-4">
                  <li>在指定教室设备登录终端账号。系统会为浏览器登记设备；不要在公共或未经批准的设备上登录。</li>
                  <li>在“今日科目”添加当天需要统计的科目，检查科目名称后再开始记录。</li>
                  <li>名单中学生默认按已交处理。找到未交学生，可按姓名或学号搜索并选择其未交科目；不同科目分别记录。</li>
                  <li>提交前检查当天科目、学生名单和未交科目。已标记未交的学生至少需要选中一门科目。</li>
                  <li>提交后查看未交人次提示。老师可在“作业情况”选择相同日期和科目，并点击手动刷新查看结果。</li>
                  <li>需要补录或纠正时，按页面当前数据重新核对并提交；如无法判断应如何更正，请先联系老师。</li>
                </ol>
              </section>

              <section id="help">
                <h2>常见问题</h2>
                <div className="mt-4 space-y-3">
                  <details className="group rounded-lg border border-ink-100 px-4 py-3">
                    <summary className="cursor-pointer font-medium text-ink-900">看不到某个菜单或学生名单怎么办？</summary>
                    <p className="mt-2 text-sm text-ink-600">
                      菜单由角色和学校配置决定。教师请联系超级管理员检查区域授权；学生请联系班主任或管理员核对账号。
                    </p>
                  </details>
                  <details className="group rounded-lg border border-ink-100 px-4 py-3">
                    <summary className="cursor-pointer font-medium text-ink-900">老师页面没有显示刚提交的作业情况？</summary>
                    <p className="mt-2 text-sm text-ink-600">
                      请确认日期和科目一致，然后点击“手动刷新”。终端提交的科目会分开显示。
                    </p>
                  </details>
                  <details className="group rounded-lg border border-ink-100 px-4 py-3">
                    <summary className="cursor-pointer font-medium text-ink-900">账号无法登录或终端提示设备数量超限？</summary>
                    <p className="mt-2 text-sm text-ink-600">
                      检查邮箱和密码；仍无法登录时联系管理员重置。终端设备上限由学校配置，需管理员清理旧设备登记。
                    </p>
                  </details>
                </div>
                <div className="mt-5 flex items-start gap-3 rounded-lg bg-ink-50 p-4 text-sm text-ink-600">
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                  <p>
                    处理账号、积分、商品或作业数据时如有疑问，请联系负责教师或学校管理员。发现账号安全问题时，
                    先退出异常设备并尽快报告。
                  </p>
                </div>
              </section>
            </div>

            <footer className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-5">
              <p className="flex items-center gap-2 text-sm text-ink-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                仅使用本人账号，并按授权范围操作。
              </p>
              <a className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700" href="/">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                返回登录
              </a>
            </footer>
          </article>
        </div>
      </div>
    </main>
  );
}

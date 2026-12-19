import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';

const SECTIONS = [
  ['scope', '一、适用范围与接受'],
  ['accounts', '二、账号与安全'],
  ['service', '三、服务与角色'],
  ['points', '四、积分规则'],
  ['redemption', '五、兑换与履约'],
  ['attendance', '六、课堂与作业记录'],
  ['content', '七、内容与知识产权'],
  ['conduct', '八、使用规范'],
  ['availability', '九、服务调整与中断'],
  ['measures', '十、违规处理'],
  ['disclaimer', '十一、责任与争议处理'],
  ['updates', '十二、条款更新与联系'],
];

export default function UserTermsPage() {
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

        <header className="mt-5 overflow-hidden rounded-2xl bg-ink-950 px-6 py-8 text-white shadow-soft sm:px-10 sm:py-10">
          <div className="flex items-center gap-2 text-sm font-medium text-brand-300">
            <FileText className="h-4 w-4" aria-hidden="true" />
            法律文件 · 01
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">平台用户协议</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/70 sm:text-base">
            本协议说明积分商城的使用规则、账号责任和积分兑换方式。使用账号登录或继续使用平台前，请阅读本协议及
            <a className="mx-1 underline underline-offset-4 hover:text-white" href="/docs/privacy-policy">
              隐私政策
            </a>
            。
          </p>
        </header>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="rounded-xl border border-ink-100 bg-white p-5 shadow-soft lg:sticky lg:top-6">
            <h2 className="text-sm font-semibold text-ink-900">本页目录</h2>
            <nav aria-label="用户协议目录" className="mt-3">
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
            <div className="mt-5 border-t border-ink-100 pt-4">
              <a className="inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:text-brand-800" href="/docs/privacy-policy">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                阅读隐私政策
              </a>
            </div>
          </aside>

          <article className="rounded-xl border border-ink-100 bg-white px-5 py-7 shadow-soft sm:px-9 sm:py-9">
            <p className="rounded-lg border border-brand-100 bg-brand-50 px-4 py-3 text-sm leading-6 text-brand-900">
              本平台服务于学校的课堂激励、积分记录和校园奖励活动。学生账号应在学校安排及家长或监护人适用的指导下使用。
            </p>

            <div className="mt-7 space-y-8 text-[15px] leading-7 text-ink-700 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink-950 [&_li]:my-2 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_p+p]:mt-3">
              <section id="scope">
                <h2>一、适用范围与接受</h2>
                <p>
                  “本平台”指学校或学校授权管理方提供的积分商城及其课堂、成长、兑换、宣传内容和点名等相关功能。
                  “用户”指使用学生、教师、管理员或终端账号访问本平台的人员。各角色可见功能不同，以账号授权为准。
                </p>
                <p>
                  用户登录或使用本平台，即表示已阅读并同意本协议及《隐私政策》。若不同意，请停止使用并联系学校负责老师或管理员。
                  未成年人应在学校管理安排及家长或监护人适用的指导下使用。
                </p>
              </section>

              <section id="accounts">
                <h2>二、账号与安全</h2>
                <ol>
                  <li>账号由学校或其授权管理员创建和分配；本平台不提供自行注册入口。用户应使用分配给本人的账号。</li>
                  <li>不得出借、转让账号或与他人共用密码。首次登录后应及时设置个人密码；在共用设备上使用后应退出登录。</li>
                  <li>发现账号遗失、密码泄露、异常操作或设备遗失时，应尽快联系学校管理员处理。</li>
                  <li>用户资料不准确或账号权限有误时，应联系学校负责人员更正；不得尝试修改接口、令牌或他人资料。</li>
                </ol>
              </section>

              <section id="service">
                <h2>三、服务与角色</h2>
                <ol>
                  <li>学生可查看本人积分、成长记录和兑换记录，并按商品规则提交兑换。</li>
                  <li>教师可在其获授权的区域内执行课堂激励、查看班级事务及经授权的学生记录。</li>
                  <li>管理员和超级管理员按各自权限维护用户、商品、校园内容、区域和终端等平台信息。</li>
                  <li>点名终端是受限的专用账号，只用于其绑定区域内的当日科目登记，不具有学生积分或普通管理功能。</li>
                  <li>平台具体功能可能按学校配置、账号角色和授权区域有所不同；未显示的功能不代表用户可通过其他方式访问。</li>
                </ol>
              </section>

              <section id="points">
                <h2>四、积分规则</h2>
                <ol>
                  <li>积分是学校用于学习与校园活动激励的内部记录，不是货币、存款、证券或可提现财产，不得买卖、转让或兑换现金。</li>
                  <li>积分由获授权的教师或管理员按照学校活动规则记录；积分明细用于说明记录时间、变动和原因。</li>
                  <li>不得通过虚构表现、重复操作、冒用身份、篡改请求或利用漏洞获取积分。发现错误时，应提供相关记录并请学校授权人员核查。</li>
                  <li>学校可按已公布的活动规则更正录入错误或处理不当记录，并保留必要的核对信息；不得以此为由要求用户自行修改数据。</li>
                  <li>积分获取、调整、有效期及活动条件如有特别规则，以学校针对相应活动发布的说明为准。</li>
                </ol>
              </section>

              <section id="redemption">
                <h2>五、兑换与履约</h2>
                <ol>
                  <li>提交兑换前应核对商品说明、所需积分、数量和库存。兑换成功后，系统生成兑换记录并按当前规则更新积分与库存。</li>
                  <li>实物商品按页面状态由学校安排线下核验和发放；数字商品或链接按页面说明获取。请勿将仅供本人使用的兑换内容公开传播。</li>
                  <li>商品可能因库存、活动安排或管理需要调整、下架。已产生的记录仍用于后续核对。</li>
                  <li>如出现重复提交、积分或库存显示异常、未收到商品或链接失效，请停止重复操作并联系教师或管理员核查。</li>
                  <li>兑换的取消、更正和补发由学校根据商品类型、实际履约情况及活动规则处理。</li>
                </ol>
              </section>

              <section id="attendance">
                <h2>六、课堂与作业记录</h2>
                <ol>
                  <li>课堂点名、积分奖励、作业科目和未交情况等记录仅用于学校开展相应的教学管理和活动。</li>
                  <li>课代表终端由指定人员在指定区域使用。提交前应核对当天科目、名单和未交学生；有误时及时告知教师或管理员。</li>
                  <li>教师查看作业记录应限于其获授权区域和工作需要。用户不得截图传播或另作无关用途。</li>
                  <li>平台记录不替代教师与学校的正式教学判断；如记录与实际情况不符，请联系负责教师核实。</li>
                </ol>
              </section>

              <section id="content">
                <h2>七、内容与知识产权</h2>
                <ol>
                  <li>平台界面、软件、标识和学校发布的内容受适用的知识产权规则保护；未经许可不得复制、修改、反向工程或用于商业目的。</li>
                  <li>教师提交宣传或视频资料时，应确保有权提交，并遵守学校审核要求及第三方内容的授权规则。</li>
                  <li>宣传内容经审核后方可发布。发现侵权、错误、失效或不适宜内容，请联系管理员处理。</li>
                  <li>学生自愿开启校园主题视频功能后，可选择审核通过的内容并主动播放；可随时关闭该功能。</li>
                </ol>
              </section>

              <section id="conduct">
                <h2>八、使用规范</h2>
                <p>用户不得实施以下行为：</p>
                <ol>
                  <li>访问、查询、导出或传播本人职责和授权范围以外的账号、学生、班级或区域信息；</li>
                  <li>攻击、扫描、干扰平台，绕过身份验证、角色控制或区域隔离，或上传恶意代码；</li>
                  <li>利用平台发布违法、欺凌、骚扰、歧视、侵犯隐私或未经学校许可的商业推广内容；</li>
                  <li>通过自动化、批量或其他不当手段影响积分、库存、兑换、签到或作业数据的真实性；</li>
                  <li>将通过平台获知的个人信息用于教学管理以外的目的，或向无关人员披露。</li>
                </ol>
              </section>

              <section id="availability">
                <h2>九、服务调整与中断</h2>
                <p>
                  学校可能因维护、升级、安全事件、网络或第三方服务故障、校务安排等原因暂停或调整部分功能。
                  管理方会在可行时通过平台或校内渠道告知重要变更。请勿仅依赖平台处理紧急或必须线下确认的教学事务。
                </p>
              </section>

              <section id="measures">
                <h2>十、违规处理</h2>
                <p>
                  对违反本协议、学校制度或适用法律的行为，学校可根据事实、影响和校内流程采取提醒、纠正记录、暂停相关功能、
                  限制或停用账号等措施。涉及学生的处理应遵循学校适用的管理程序；用户可向学校负责人员提出核查请求。
                </p>
              </section>

              <section id="disclaimer">
                <h2>十一、责任与争议处理</h2>
                <p>
                  用户应对本人账号下的操作负责，并及时检查关键记录。因用户泄露密码、超出授权使用或未按说明操作造成的影响，
                  应配合学校核查和纠正。学校将依适用法律和校内制度处理服务争议；本协议不排除任何依法不得排除的用户权利。
                </p>
              </section>

              <section id="updates">
                <h2>十二、条款更新与联系</h2>
                <p>
                  学校可因功能、管理规则或法律要求更新本协议，并通过平台或校内渠道公布。更新内容自公布或另行说明的日期起适用。
                  有关账号、积分、兑换、作业记录或隐私请求，请联系任课教师、学校管理员或学校指定的平台负责人。
                </p>
                <p>
                  本协议用于说明平台使用规则，不替代学校正式规章制度或适用法律法规。如与强制性法律规定不一致，以法律规定为准。
                </p>
              </section>
            </div>

            <footer className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-5">
              <a className="text-sm font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800" href="/docs/privacy-policy">
                下一份文件：隐私政策
              </a>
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

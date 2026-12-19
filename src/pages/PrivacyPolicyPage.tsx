import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import {
  DEFAULT_PRIVACY_POLICY_CONFIG,
  hasUnresolvedPrivacyPolicyValues,
  parsePrivacyPolicyConfig,
  type PrivacyPolicyConfig,
} from '../lib/privacyPolicy';

const SECTIONS = [
  ['controller', '一、管理主体与适用范围'],
  ['information', '二、处理的信息'],
  ['purpose', '三、使用目的'],
  ['storage', '四、浏览器存储'],
  ['sharing', '五、共享与第三方服务'],
  ['retention', '六、保存与安全'],
  ['rights', '七、用户权利与请求'],
  ['minors', '八、未成年人保护'],
  ['changes', '九、政策更新与联系'],
];

export default function PrivacyPolicyPage() {
  const [policyConfig, setPolicyConfig] = useState<PrivacyPolicyConfig>(
    DEFAULT_PRIVACY_POLICY_CONFIG,
  );
  const [configStatus, setConfigStatus] = useState<
    'loading' | 'ready' | 'incomplete' | 'missing' | 'invalid'
  >('loading');

  useEffect(() => {
    let active = true;
    void fetch('/privacy-policy.config.json')
      .then(async (response) => {
        if (response.status === 404) {
          if (active) setConfigStatus('missing');
          return;
        }
        if (!response.ok) throw new Error(`隐私政策配置读取失败：HTTP ${response.status}`);
        if (!response.headers.get('content-type')?.includes('application/json')) {
          if (active) setConfigStatus('missing');
          return;
        }
        const value: unknown = await response.json();
        const parsed = parsePrivacyPolicyConfig(value);
        if (active) {
          setPolicyConfig(parsed);
          setConfigStatus(hasUnresolvedPrivacyPolicyValues(parsed) ? 'incomplete' : 'ready');
        }
      })
      .catch(() => {
        if (active) setConfigStatus('invalid');
      });

    return () => {
      active = false;
    };
  }, []);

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
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            法律文件 · 02
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">隐私政策</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/70 sm:text-base">
            本政策说明积分商城在提供校园积分、兑换、成长和作业记录服务时，如何处理必要的账号和使用信息。
            请同时阅读
            <a className="mx-1 underline underline-offset-4 hover:text-white" href="/docs/user-terms">
              平台用户协议
            </a>
            。
          </p>
        </header>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="rounded-xl border border-ink-100 bg-white p-5 shadow-soft lg:sticky lg:top-6">
            <h2 className="text-sm font-semibold text-ink-900">本页目录</h2>
            <nav aria-label="隐私政策目录" className="mt-3">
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
              <a className="text-sm font-medium text-brand-700 hover:text-brand-800" href="/docs/user-terms">
                阅读平台用户协议
              </a>
            </div>
          </aside>

          <article className="rounded-xl border border-ink-100 bg-white px-5 py-7 shadow-soft sm:px-9 sm:py-9">
            {configStatus !== 'ready' && (
              <div
                role="status"
                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950"
              >
                {configStatus === 'loading'
                  ? '正在读取本部署实例的隐私政策信息…'
                  : configStatus === 'missing'
                    ? '本部署实例尚未配置管理主体、联系渠道和数据保存期限。正式启用前，请按 docs/privacy-policy-deployment.md 配置 public/privacy-policy.config.json 并完成学校审核。'
                    : configStatus === 'incomplete'
                      ? '本部署实例的隐私政策仍有未核实或待填写内容。请确认实际学校管理责任主体和数据存储区域，并完成学校审核后再正式启用。'
                      : '隐私政策配置缺失或格式无效，目前显示的是模板占位内容。请检查 public/privacy-policy.config.json 并完成学校审核。'}
              </div>
            )}

            <div className="mt-7 space-y-8 text-[15px] leading-7 text-ink-700 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink-950 [&_li]:my-2 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_p+p]:mt-3">
              <section id="controller">
                <h2>一、管理主体与适用范围</h2>
                <p>
                  本部署实例的项目维护者为 <strong>{policyConfig.controllerName}</strong>，负责平台技术维护并接收平台相关联系请求。
                  如本平台用于学校教学管理或处理学校管理的学生资料，实际决定处理目的和方式的学校或授权机构应另行确认，
                  并承担相应的管理责任。
                </p>
                <ul className="mt-3 list-disc space-y-1 pl-6">
                  <li>负责部门或岗位：{policyConfig.contactDepartment}</li>
                  <li>公共联系邮箱：{policyConfig.contactEmail}</li>
                  <li>公开联系电话：{policyConfig.contactPhone || '未提供'}</li>
                </ul>
              </section>

              <section id="information">
                <h2>二、处理的信息</h2>
                <ol>
                  <li>
                    <strong>账号与身份信息：</strong>
                    学校创建账号时录入的姓名、邮箱、学号、角色及所属区域等，用于识别账号、登录和权限管理。
                  </li>
                  <li>
                    <strong>积分与兑换信息：</strong>
                    积分余额、积分变动原因、商品兑换内容、数量、状态和时间，用于奖励记录、兑换履约和争议核对。
                  </li>
                  <li>
                    <strong>课堂和作业信息：</strong>
                    学校使用相关功能时产生的区域、日期、科目、应交名单和提交情况，用于课堂管理。并非所有账号或班级都会使用这些功能。
                  </li>
                  <li>
                    <strong>偏好与内容操作：</strong>
                    学生自愿设置的校园视频偏好，以及宣传内容的展示或点击事件，用于保存用户选择和管理内容展示情况。
                  </li>
                  <li>
                    <strong>安全及设备信息：</strong>
                    登录会话、必要的请求和操作记录；终端账号还会使用浏览器生成的设备标识进行设备数量限制和解绑管理。
                  </li>
                </ol>
                <p>
                  登录会话、侧栏偏好、终端设备标识以及宣传内容展示频次可能保存在当前浏览器的本地存储中。
                  清理浏览器数据可能导致退出登录、偏好重置或终端重新登记。
                </p>
              </section>

              <section id="purpose">
                <h2>三、使用目的</h2>
                <p>上述信息仅在提供和维护校园服务所需范围内使用，主要包括：</p>
                <ol>
                  <li>完成账号验证、角色权限和区域访问控制；</li>
                  <li>记录和核对积分、兑换、商品库存及课堂作业情况；</li>
                  <li>响应用户请求、处理数据差错、维护系统安全和排查故障；</li>
                  <li>管理经审核的校园宣传内容、学生主动选择的视频偏好及相关展示事件；</li>
                  <li>遵守学校管理制度和适用的法律法规要求。</li>
                </ol>
                <p>平台不以出售个人信息或向用户投放商业广告为目的处理上述信息。</p>
              </section>

              <section id="storage">
                <h2>四、浏览器存储</h2>
                <p>
                  为维持登录状态和必要的界面体验，平台会使用浏览器本地存储或会话存储保存登录会话、侧栏展开状态、
                  宣传内容展示频次及终端设备标识。终端设备标识用于设备登记，不是生物识别信息，也不用于跨网站追踪。
                  用户可通过浏览器设置清理这些数据；清理后可能需要重新登录或由管理员重新绑定终端设备。
                </p>
              </section>

              <section id="sharing">
                <h2>五、共享与第三方服务</h2>
                <ol>
                  <li>
                    学校授权的教师和管理员可按角色及区域权限访问履行职责所需的信息。学生只能访问为本人提供的记录；
                    终端账号的访问范围受其绑定区域和专用权限限制。
                  </li>
                  <li>
                    平台依赖 Supabase 提供身份认证和数据服务，依赖 Cloudflare 提供网页托管、接口运行及（启用时）人机验证。
                    这些服务商在提供服务所需范围内处理数据。当前部署的数据存储区域为：{policyConfig.serviceRegion}。
                  </li>
                  <li>
                    如果学生主动选择并播放校园视频，播放器会连接哔哩哔哩等外部视频服务。外部服务可能依其自身政策处理连接请求信息；
                    关闭或不启用该功能即可避免加载播放器。
                  </li>
                  <li>除上述服务和学校授权的管理用途外，学校不会因本政策而公开或出售用户个人信息；法律法规另有要求的除外。</li>
                </ol>
              </section>

              <section id="retention">
                <h2>六、保存与安全</h2>
                <p>
                  本部署实例计划将下列服务器端记录保存至 2028 年 12 月 19 日，并在期限届满后安排删除或匿名化；
                  如法律法规要求继续保存，则按适用规定处理。浏览器中的本地数据按下列说明处理：
                </p>
                <ul className="list-disc space-y-1 pl-6">
                  <li>账号与身份资料：{policyConfig.retention.accounts}</li>
                  <li>积分与兑换记录：{policyConfig.retention.pointsAndRedemptions}</li>
                  <li>课堂与作业记录：{policyConfig.retention.classAndAssignmentRecords}</li>
                  <li>安全日志：{policyConfig.retention.securityLogs}</li>
                  <li>终端设备登记：{policyConfig.retention.terminalDevices}</li>
                  <li>浏览器本地及会话存储：{policyConfig.retention.browserStorage}</li>
                </ul>
                <p>
                  平台通过角色和区域权限限制数据访问，并采取适当的技术和管理措施保护信息。任何网络服务都无法保证绝对安全；
                  若发现疑似账号滥用或信息泄露，请立即联系{policyConfig.contactDepartment}，并避免继续传播相关资料。
                </p>
              </section>

              <section id="rights">
                <h2>七、用户权利与请求</h2>
                <p>
                  用户可通过本政策列出的邮箱向项目维护者提出查询、更正或了解本人信息处理情况的请求。涉及学校教学管理或学校管理的学生资料时，
                  项目维护者应将请求转交实际负责的学校或授权机构处理。对于账号、积分或兑换记录，可先在平台查看，再联系负责教师核对。
                  删除、限制处理或导出请求将结合管理责任、记录保存要求及适用规定处理。
                </p>
              </section>

              <section id="minors">
                <h2>八、未成年人保护</h2>
                <p>
                  本平台用于校园场景，部分用户可能为未成年人。学校应依据适用规定履行告知、授权和必要的监护人沟通程序，
                  并限制信息访问范围。家长或监护人如需了解、查询或更正相关信息，可联系项目维护者转交实际负责的学校或授权机构。
                </p>
              </section>

              <section id="changes">
                <h2>九、政策更新与联系</h2>
                <p>
                  当功能、服务商配置或处理目的发生变化时，学校将更新本政策并通过平台或校内渠道告知。涉及重要变化时，
                  学校会按适用规定履行相应告知或授权程序。
                </p>
                <p>
                  如需提出隐私相关请求，请联系{policyConfig.contactDepartment}，邮箱：
                  <a
                    className="font-medium text-brand-700 underline underline-offset-2"
                    href={`mailto:${policyConfig.contactEmail}`}
                  >
                    {policyConfig.contactEmail}
                  </a>
                  {policyConfig.contactPhone ? `，电话：${policyConfig.contactPhone}` : ''}。
                  项目维护者：{policyConfig.controllerName}。若涉及学校管理的学生数据，请由实际负责的学校或授权机构确认处理。
                </p>
              </section>
            </div>

            <footer className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-5">
              <a className="text-sm font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800" href="/docs/user-terms">
                上一份文件：平台用户协议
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

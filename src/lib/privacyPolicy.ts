import { z } from 'zod';

export const privacyPolicyConfigSchema = z.object({
  controllerName: z.string().trim().min(1),
  contactDepartment: z.string().trim().min(1),
  contactEmail: z.string().trim().min(1),
  contactPhone: z.string().trim(),
  serviceRegion: z.string().trim().min(1),
  retention: z.object({
    accounts: z.string().trim().min(1),
    pointsAndRedemptions: z.string().trim().min(1),
    classAndAssignmentRecords: z.string().trim().min(1),
    securityLogs: z.string().trim().min(1),
    terminalDevices: z.string().trim().min(1),
    browserStorage: z.string().trim().min(1),
  }),
});

export type PrivacyPolicyConfig = z.infer<typeof privacyPolicyConfigSchema>;

export const DEFAULT_PRIVACY_POLICY_CONFIG: PrivacyPolicyConfig = {
  controllerName: '【填写学校或实际管理机构的正式名称】',
  contactDepartment: '【填写负责部门或岗位】',
  contactEmail: '【填写学校公共联系邮箱】',
  contactPhone: '【填写学校公开联系电话；没有可留空】',
  serviceRegion: '【填写实际数据存储区域；请按服务配置确认】',
  retention: {
    accounts: 'X年（例如：自账号停用之日起 X 年）',
    pointsAndRedemptions: 'X年（例如：自记录形成之日起 X 年）',
    classAndAssignmentRecords: 'X年（例如：自学期结束之日起 X 年）',
    securityLogs: 'X天（例如：自日志产生之日起 X 天）',
    terminalDevices: 'X天（例如：解绑或停用后 X 天）',
    browserStorage: '【说明在退出、清除或到期后如何处理】',
  },
};

export function parsePrivacyPolicyConfig(value: unknown): PrivacyPolicyConfig {
  return privacyPolicyConfigSchema.parse(value);
}

export function hasUnresolvedPrivacyPolicyValues(config: PrivacyPolicyConfig): boolean {
  const values = [
    config.controllerName,
    config.contactDepartment,
    config.contactEmail,
    config.contactPhone,
    config.serviceRegion,
    ...Object.values(config.retention),
  ];
  return values.some((value) => /【|尚未核实|待填写|\bX(?:天|月|年)\b/i.test(value));
}

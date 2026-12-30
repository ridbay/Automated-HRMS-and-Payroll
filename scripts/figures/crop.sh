#!/usr/bin/env bash
# Cut the regions used by Figures 4.1-4.11 out of the raw screenshots.
# Usage: scripts/figures/crop.sh    (run after recapturing; reads and writes project/figures/screens)
# Offsets are in screenshot pixels (2x CSS pixels): name, output, WxH+X+Y.
set -euo pipefail
cd "$(dirname "$0")/../../project/figures/screens"

while read -r src out box; do
  [ -z "$src" ] || magick "$src.png" -crop "$box" +repage "$out.png"
done <<'CROPS'
fig4_1a_login fig4_1a_login_crop 860x1000+1010+400
fig4_1b_force_change fig4_1b_force_change_crop 860x1180+1010+310
fig4_2a_directory fig4_2a_directory_crop 2370x1560+500+150
fig4_2_leave fig4_2_leave_crop 2370x1370+500+160
fig4_2_audit fig4_2_audit_crop 2370x930+500+150
fig4_3_offboarding fig4_3_offboarding_crop 1344x1960+1536+0
fig4_4a_employee fig4_4a_employee_crop 2370x910+500+150
fig4_4b_register fig4_4b_register_crop 2370x1970+500+150
fig4_4c_policy fig4_4c_policy_crop 1210x1095+500+150
fig4_5a_balances fig4_5a_balances_crop 2370x820+500+150
fig4_5b_form fig4_5b_form_crop 1590x870+890+350
fig4_5c_approvals fig4_5c_approvals_crop 2370x1120+500+150
fig4_6a_kanban fig4_6a_kanban_crop 2690x1890+510+150
fig4_6b_evaluation fig4_6b_evaluation_crop 1791x2150+1089+0
fig4_6c_timeline fig4_6c_timeline_crop 1791x2150+1089+0
fig4_7_careers_requisition fig4_7_careers_crop 2880x1000+0+0
fig4_8b_payroll_main fig4_8_payroll_crop 2370x1360+500+150
fig4_8a_payroll_dashboard fig4_8a_dashboard_crop 2370x1640+500+150
fig4_9a_payslip fig4_9a_payslip_crop 1860x1640+750+235
fig4_9b_compliance fig4_9b_compliance_crop 2370x1610+500+150
fig4_10_performance fig4_10_timeline_crop 2370x1135+500+150
fig4_10_stage_editor fig4_10_editor_crop 1405x1860+740+70
fig4_11a_ai_scoped fig4_11a_ai_crop 890x620+1990+0
fig4_11b_ai_refusal fig4_11b_ai_crop 890x620+1990+0
CROPS

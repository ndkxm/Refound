import { useMutation, useQuery } from '@tanstack/react-query';

import { queryClient } from '@/lib/query-client';

import { type AdminCommand, listReports, reportItem, runAdminCommand } from '../api/moderation-api';

const reportsKey = ['admin', 'reports'] as const;

export function useReportItem(itemId: string) {
  return useMutation({ mutationFn: (reason: string) => reportItem(itemId, reason) });
}

export function useReports() {
  return useQuery({ queryKey: reportsKey, queryFn: listReports });
}

/** Xử lý xong thì tải lại hàng chờ, tin và claim (trạng thái của chúng vừa đổi). */
export function useAdminCommand() {
  return useMutation({
    mutationFn: (cmd: AdminCommand) => runAdminCommand(cmd),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reportsKey });
      void queryClient.invalidateQueries({ queryKey: ['items'] });
      void queryClient.invalidateQueries({ queryKey: ['claims'] });
    },
  });
}

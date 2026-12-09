// src/pages/Notifications.jsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckmarkCircle02Icon,
  Delete02Icon,
  Notification03Icon,
  Tick02Icon,
} from '@hugeicons/core-free-icons';
import service from '../api/service';
import ContentArea from '../components/layout/ContentArea';
import { usePageHeader } from '../context/headerContext';
import { Button, Card, Label, Select } from '../components/ui';
import { DataTable } from '../components/shared/DataTable';
import { FilterToolbar } from '../components/shared/FilterToolbar';
import { Pagination } from '../components/shared/Pagination';
import { SegmentedControl } from '../components/shared/SegmentedControl';
import { useToast } from '../components/shared/toastContext';

const TYPE_META = {
  SALE_CREATED: { label: 'Sale Created', variant: 'blue' },
  SALE_UPDATED: { label: 'Sale Updated', variant: 'blue' },
  SALE_DELETED: { label: 'Sale Deleted', variant: 'red' },
  PRODUCT_CREATED: { label: 'Product Created', variant: 'green' },
  PRODUCT_UPDATED: { label: 'Product Updated', variant: 'green' },
  PRODUCT_DELETED: { label: 'Product Deleted', variant: 'red' },
  LOW_STOCK: { label: 'Low Stock', variant: 'yellow' },
  OUT_OF_STOCK: { label: 'Out of Stock', variant: 'red' },
  CUSTOMER_CREATED: { label: 'Customer Added', variant: 'blue' },
  CUSTOMER_UPDATED: { label: 'Customer Updated', variant: 'blue' },
  CUSTOMER_DELETED: { label: 'Customer Deleted', variant: 'red' },
  DUE_REMINDER: { label: 'Overdue Reminder', variant: 'yellow' },
  PAYMENT_RECEIVED: { label: 'Payment Received', variant: 'green' },
  EMPLOYEE_CREATED: { label: 'Employee Added', variant: 'gray' },
  EMPLOYEE_UPDATED: { label: 'Employee Updated', variant: 'gray' },
  EMPLOYEE_DELETED: { label: 'Employee Deleted', variant: 'red' },
  LOGIN_ALERT: { label: 'Login Alert', variant: 'blue' },
  SYSTEM_ALERT: { label: 'System Alert', variant: 'gray' },
  SALE_UPDATE_RESTORE: { label: 'Stock Restored', variant: 'green' },
  SALE_UPDATE_DEDUCT: { label: 'Stock Deducted', variant: 'yellow' },
};

const timeAgo = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

const PAGE_SIZE = 20;

export default function Notifications() {
  const { toast } = useToast();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [typeF, setTypeF] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter === 'unread') params.filter = 'unread';
      if (filter === 'read') params.filter = 'read';
      if (typeF) params.type = typeF;
      const res = await service.getNotifications(params);
      setList(Array.isArray(res) ? res : []);
      setCurrentPage(1);
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [filter, typeF]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await service.markNotificationRead(id);
    } finally {
      setList((p) => p.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    }
  };

  const markAll = useCallback(async () => {
    try {
      await service.markAllNotificationsRead();
      setList((p) => p.map((n) => ({ ...n, isRead: true })));
      toast.success('All marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    }
  }, [toast]);

  const del = async (id) => {
    try {
      await service.deleteNotification(id);
      setList((p) => p.filter((n) => n._id !== id));
    } catch {
      toast.error('Failed to delete notification');
    }
  };

  const clearRead = useCallback(async () => {
    try {
      await service.deleteReadNotifications();
      setList((p) => p.filter((n) => !n.isRead));
      toast.success('Cleared read notifications');
    } catch {
      toast.error('Failed to clear read notifications');
    }
  }, [toast]);

  const generate = async () => {
    setGen(true);
    try {
      const r = await service.generateSystemNotifications();
      toast.success(`Generated ${r.created} alerts`);
      await load();
    } catch {
      toast.error('Failed to generate notifications');
    } finally {
      setGen(false);
    }
  };

  const unread = list.filter((n) => !n.isRead).length;
  const shown =
    filter === 'read' ? list.filter((n) => n.isRead) : filter === 'unread' ? list.filter((n) => !n.isRead) : list;
  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedShown = shown.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'state',
      header: '',
      render: (n) => (
        <span
          className={`inline-block size-2.5 rounded-full ${
            n.isRead ? 'bg-b-depth2' : 'bg-primary-01'
          }`}
        />
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (n) => {
        const meta = TYPE_META[n.type] || { label: n.type, variant: 'gray' };
        return <Label variant={meta.variant}>{meta.label}</Label>;
      },
    },
    {
      key: 'message',
      header: 'Message',
      render: (n) => (
        <p className={`text-body-2 ${!n.isRead ? 'font-semibold text-t-primary' : 'text-t-secondary'}`}>
          {n.message}
        </p>
      ),
    },
    {
      key: 'time',
      header: 'Time',
      render: (n) => <span className="text-caption text-t-tertiary whitespace-nowrap">{timeAgo(n.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (n) => (
        <div className="inline-flex items-center gap-1.5">
          {!n.isRead && (
            <Button type="button" variant="stroke" size="xs" icon={Tick02Icon} onClick={() => markRead(n._id)}>
              Read
            </Button>
          )}
          <Button
            type="button"
            variant="danger"
            size="xs"
            icon={Delete02Icon}
            aria-label="Delete notification"
            onClick={() => del(n._id)}
          />
        </div>
      ),
    },
  ];

  const extraHeaderActions = useMemo(
    () => (
      <>
        {unread > 0 && <Label variant="blue">{unread} unread</Label>}
        {unread > 0 && (
          <Button type="button" variant="stroke" size="sm" icon={CheckmarkCircle02Icon} onClick={markAll}>
            <span className="max-sm:hidden">Mark all read</span>
          </Button>
        )}
        <Button type="button" variant="stroke" size="sm" icon={Delete02Icon} onClick={clearRead}>
          <span className="max-sm:hidden">Clear read</span>
        </Button>
      </>
    ),
    [unread, markAll, clearRead]
  );

  usePageHeader({
    title: 'Notifications',
    onRefresh: load,
    refreshing: loading,
    extraActions: extraHeaderActions,
    primaryAction: {
      label: 'Scan & Generate',
      shortLabel: 'Generate',
      icon: Notification03Icon,
      onClick: generate,
      loading: generating,
      disabled: generating,
    },
  });

  return (
    <ContentArea>
      <FilterToolbar>
        <SegmentedControl
          value={filter}
          onChange={(f) => {
            setFilter(f);
            setCurrentPage(1);
          }}
          items={[
            { id: 'all', label: 'All' },
            { id: 'unread', label: 'Unread' },
            { id: 'read', label: 'Read' },
          ]}
        />

        <div className="w-full sm:w-56">
          <Select
            aria-label="Filter notification type"
            value={typeF}
            onChange={(val) => {
              setTypeF(val);
              setCurrentPage(1);
            }}
            options={[
              { value: '', label: 'All types' },
              ...Object.entries(TYPE_META).map(([k, v]) => ({ value: k, label: v.label })),
            ]}
          />
        </div>

        <span className="text-caption text-t-secondary ml-auto">
          {shown.length} notification{shown.length !== 1 ? 's' : ''}
        </span>
      </FilterToolbar>

      <Card noPadding>
        <DataTable
          columns={columns}
          rows={pagedShown}
          rowKey="_id"
          loading={loading}
          emptyState={{
            icon: Notification03Icon,
            title: 'No notifications',
            description: 'Click "Scan & Generate" to check for new inventory or overdue alerts.',
          }}
          renderMobileCard={(n) => {
            const meta = TYPE_META[n.type] || { label: n.type, variant: 'gray' };
            return (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="size-2 rounded-full bg-primary-01" />}
                    <Label variant={meta.variant}>{meta.label}</Label>
                  </div>
                  <span className="text-caption text-t-tertiary">{timeAgo(n.createdAt)}</span>
                </div>

                <p className={`text-body-2 ${!n.isRead ? 'font-semibold text-t-primary' : 'text-t-secondary'}`}>
                  {n.message}
                </p>

                <div className="flex items-center justify-end gap-2">
                  {!n.isRead && (
                    <Button type="button" variant="stroke" size="xs" icon={Tick02Icon} onClick={() => markRead(n._id)}>
                      Read
                    </Button>
                  )}
                  <Button type="button" variant="danger" size="xs" icon={Delete02Icon} onClick={() => del(n._id)}>
                    Delete
                  </Button>
                </div>
              </div>
            );
          }}
        />

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-s-subtle">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={shown.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </Card>
    </ContentArea>
  );
}

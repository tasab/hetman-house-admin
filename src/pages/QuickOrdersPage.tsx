import { useEffect, useState } from 'react'
import { Table, Tag, Select, Typography, message, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { getQuickOrders, updateQuickOrderStatus } from '@/api/orders'
import type { QuickOrder, QuickOrderStatus, QuickOrderItem } from '@/api/orders'

const { Title, Text } = Typography

const STATUS_CONFIG: Record<QuickOrderStatus, { color: string; label: string }> = {
  NEW:         { color: 'blue',   label: 'Нове' },
  IN_PROGRESS: { color: 'orange', label: 'В обробці' },
  COMPLETED:   { color: 'green',  label: 'Виконано' },
  CANCELLED:   { color: 'red',    label: 'Скасовано' },
}

const STATUS_OPTIONS = (Object.keys(STATUS_CONFIG) as QuickOrderStatus[]).map((key) => ({
  value: key,
  label: STATUS_CONFIG[key].label,
}))

export default function QuickOrdersPage() {
  const [orders, setOrders] = useState<QuickOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<number | null>(null)

  useEffect(() => {
    getQuickOrders()
      .then(setOrders)
      .catch(() => message.error('Помилка завантаження замовлень'))
      .finally(() => setLoading(false))
  }, [])

  const handleStatusChange = async (id: number, status: QuickOrderStatus) => {
    setUpdating(id)
    try {
      const updated = await updateQuickOrderStatus(id, status)
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)))
    } catch {
      message.error('Не вдалося оновити статус')
    } finally {
      setUpdating(null)
    }
  }

  const columns: ColumnsType<QuickOrder> = [
    {
      title: '№',
      dataIndex: 'id',
      key: 'id',
      width: 150,
      render: (id: number, r: QuickOrder) => (
        <div>
          <Text type="secondary">{r.number ?? `#${id}`}</Text>
          <div>
            <Tag color={r.type === 'CHECKOUT' ? 'gold' : 'purple'} style={{ marginTop: 4 }}>
              {r.type === 'CHECKOUT' ? 'З доставкою' : 'Швидке'}
            </Tag>
          </div>
        </div>
      ),
    },
    {
      title: 'Дата',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v: string) =>
        new Date(v).toLocaleString('uk-UA', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
    },
    {
      title: 'Телефон',
      dataIndex: 'phone',
      key: 'phone',
      width: 160,
      render: (phone: string, r: QuickOrder) => (
        <div>
          {r.name && <div>{r.name}</div>}
          <a href={`tel:${phone}`} style={{ fontWeight: 600 }}>{phone}</a>
          {r.email && <div><Text type="secondary" style={{ fontSize: 12 }}>{r.email}</Text></div>}
        </div>
      ),
    },
    {
      title: 'Доставка (Нова Пошта)',
      key: 'delivery',
      render: (_: unknown, r: QuickOrder) =>
        r.city ? (
          <div style={{ maxWidth: 260 }}>
            <div>{r.city}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>{r.warehouse}</Text>
          </div>
        ) : (
          <Text type="secondary">уточнити телефоном</Text>
        ),
    },
    {
      title: 'Товари',
      dataIndex: 'items',
      key: 'items',
      render: (items: QuickOrderItem[]) => {
        const total = items.reduce((s, i) => s + i.quantity, 0)
        const sum = items.reduce((s, i) => s + Number(i.price) * i.quantity, 0)
        // total з сервера — ціни з БД на момент замовлення
        const preview = items.map((i) => `${i.name} × ${i.quantity}`).join('\n')
        return (
          <Tooltip title={<pre style={{ margin: 0, fontSize: 12 }}>{preview}</pre>}>
            <span style={{ cursor: 'default', borderBottom: '1px dashed #aaa' }}>
              {total} шт. · {sum.toLocaleString('uk-UA')} ₴
            </span>
          </Tooltip>
        )
      },
    },
    {
      title: 'Коментар',
      dataIndex: 'comment',
      key: 'comment',
      render: (comment: string | null) =>
        comment ? (
          <Text style={{ maxWidth: 240, display: 'block' }} ellipsis={{ tooltip: comment }}>
            {comment}
          </Text>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      key: 'status',
      width: 180,
      render: (status: QuickOrderStatus, record: QuickOrder) => (
        <Select
          value={status}
          size="small"
          style={{ width: 150 }}
          loading={updating === record.id}
          onChange={(val) => handleStatusChange(record.id, val)}
          options={STATUS_OPTIONS}
          labelRender={({ value }) => {
            const s = STATUS_CONFIG[value as QuickOrderStatus]
            return <Tag color={s.color} style={{ margin: 0 }}>{s.label}</Tag>
          }}
        />
      ),
    },
  ]

  const newCount = orders.filter((o) => o.status === 'NEW').length

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>Швидкі замовлення</Title>
        {newCount > 0 && (
          <Tag color="blue">{newCount} нових</Tag>
        )}
      </div>

      <Table
        dataSource={orders}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 25, showSizeChanger: false }}
        expandable={{
          expandedRowRender: (record) => (
            <div style={{ padding: '8px 16px' }}>
              <table style={{ borderCollapse: 'collapse', width: '100%', maxWidth: 480 }}>
                <thead>
                  <tr>
                    {['Назва', 'Ціна', 'Кількість', 'Сума'].map((h) => (
                      <th key={h} style={{ textAlign: 'left', padding: '4px 12px 4px 0', fontSize: 12, color: '#888', fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {record.items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ padding: '4px 12px 4px 0', fontSize: 13 }}>{item.name}</td>
                      <td style={{ padding: '4px 12px 4px 0', fontSize: 13 }}>{Number(item.price).toLocaleString('uk-UA')} ₴</td>
                      <td style={{ padding: '4px 12px 4px 0', fontSize: 13 }}>{item.quantity}</td>
                      <td style={{ padding: '4px 0', fontSize: 13, fontWeight: 600 }}>
                        {(Number(item.price) * item.quantity).toLocaleString('uk-UA')} ₴
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {record.comment && (
                <div style={{ marginTop: 8, fontSize: 13, color: '#555' }}>
                  <strong>Коментар:</strong> {record.comment}
                </div>
              )}
            </div>
          ),
          rowExpandable: () => true,
        }}
        rowClassName={(record) => record.status === 'NEW' ? 'order-row-new' : ''}
      />
    </div>
  )
}

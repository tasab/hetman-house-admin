import { Card, Col, Row, Statistic, Typography } from 'antd'
import { ShoppingOutlined, InboxOutlined, UserOutlined, DollarOutlined } from '@ant-design/icons'

const { Title } = Typography

export default function DashboardPage() {
  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>Дашборд</Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Statistic title="Замовлення сьогодні" value={0} prefix={<ShoppingOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Statistic title="Товарів" value={0} prefix={<InboxOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Statistic title="Користувачів" value={0} prefix={<UserOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Statistic title="Дохід сьогодні" value={0} prefix={<DollarOutlined />} suffix="₴" />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

import { useEffect, useState } from 'react'
import {
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Switch,
  Table,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd'
import { PlusOutlined, LoadingOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  deleteProductImage,
  getCategories,
  uploadImage,
} from '@/api/products'
import type { Product, Category, CreateProductDto, UploadedImageUrls, ProductImage } from '@/api/products'

const { Title } = Typography

type PendingImage = UploadedImageUrls & { id?: number; saved?: boolean }

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([])
  const [form] = Form.useForm<CreateProductDto>()

  useEffect(() => {
    Promise.all([getAdminProducts(), getCategories()])
      .then(([prods, cats]) => {
        setProducts(prods)
        setCategories(cats)
      })
      .catch(() => message.error('Помилка завантаження'))
      .finally(() => setLoading(false))
  }, [])

  const handleUpload = async (file: File) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
    const allowedExt = /\.(jpe?g|png|webp|gif)$/i

    if (!allowed.includes(file.type) || !allowedExt.test(file.name)) {
      message.error('Дозволені формати: JPG, PNG, WEBP, GIF')
      return false
    }

    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      message.error('Файл занадто великий. Максимум 10 МБ')
      return false
    }

    setUploading(true)
    try {
      const urls = await uploadImage(file)
      setPendingImages((prev) => [...prev, urls])
    } catch {
      message.error('Помилка завантаження фото')
    } finally {
      setUploading(false)
    }
    return false
  }

  const handleRemoveImage = async (img: PendingImage, index: number) => {
    if (img.saved && img.id && editingProduct) {
      try {
        await deleteProductImage(editingProduct.id, img.id)
      } catch {
        message.error('Помилка видалення фото')
        return
      }
    }
    setPendingImages((prev) => prev.filter((_, i) => i !== index))
  }

  const openEdit = (product: Product) => {
    setEditingProduct(product)
    const imgs: PendingImage[] = product.images.map((img: ProductImage) => ({
      id: img.id,
      saved: true,
      original: img.original,
      thumb: img.thumb,
      medium: img.medium,
      large: img.large,
    }))
    setPendingImages(imgs)
    form.setFieldsValue({
      name: product.name,
      description: product.description ?? undefined,
      price: Number(product.price),
      collection: product.collection ?? undefined,
      inStock: product.inStock,
      stock: product.stock,
      categoryId: product.categoryId,
    })
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingProduct(null)
    setPendingImages([])
    form.resetFields()
  }

  const handleSubmit = async (values: CreateProductDto) => {
    setSaving(true)
    try {
      const payload = { ...values, images: pendingImages.map(({ original, thumb, medium, large }) => ({ original, thumb, medium, large })) }

      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, payload)
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
        message.success('Товар оновлено')
      } else {
        const product = await createProduct(payload)
        setProducts((prev) => [product, ...prev])
        message.success('Товар додано')
      }
      closeModal()
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Помилка')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteProduct(id)
      setProducts((prev) => prev.filter((p) => p.id !== id))
      message.success('Товар видалено')
    } catch {
      message.error('Помилка видалення')
    }
  }

  const columns: ColumnsType<Product> = [
    {
      title: 'Назва',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{name}</div>
          {record.collection && (
            <div style={{ fontSize: 12, color: '#888' }}>{record.collection}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Категорія',
      dataIndex: ['category', 'name'],
      key: 'category',
    },
    {
      title: 'Ціна',
      dataIndex: 'price',
      key: 'price',
      render: (price: string) => `${Number(price).toLocaleString('uk-UA')} ₴`,
    },
    {
      title: 'Статус',
      dataIndex: 'inStock',
      key: 'inStock',
      render: (v: boolean) => <Tag color={v ? 'green' : 'red'}>{v ? 'В наявності' : 'Немає'}</Tag>,
    },
    {
      title: 'Кількість',
      dataIndex: 'stock',
      key: 'stock',
      width: 100,
      render: (v: number) => (
        <span style={{ fontWeight: 600, color: v === 0 ? '#ff4d4f' : v <= 5 ? '#fa8c16' : '#52c41a' }}>
          {v} шт.
        </span>
      ),
    },
    {
      title: 'Фото',
      dataIndex: 'images',
      key: 'images',
      render: (images: ProductImage[]) =>
        images?.length ? (
          <div style={{ display: 'flex', gap: 4 }}>
            {images.slice(0, 3).map((img) => (
              <img key={img.id} src={img.thumb} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }} />
            ))}
            {images.length > 3 && <span style={{ color: '#888', fontSize: 12, alignSelf: 'center' }}>+{images.length - 3}</span>}
          </div>
        ) : (
          <span style={{ color: '#ccc' }}>—</span>
        ),
    },
    {
      title: '',
      key: 'actions',
      width: 80,
      render: (_: unknown, record: Product) => (
        <div style={{ display: 'flex', gap: 4 }}>
          <Button icon={<EditOutlined />} size="small" onClick={() => openEdit(record)} />
          <Popconfirm
            title="Видалити товар?"
            description="Всі фото також будуть видалені з S3"
            onConfirm={() => handleDelete(record.id)}
            okText="Так"
            cancelText="Ні"
          >
            <Button icon={<DeleteOutlined />} size="small" danger />
          </Popconfirm>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>Товари</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          Додати товар
        </Button>
      </div>

      <Table
        dataSource={products}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 20 }}
      />

      <Modal
        title={editingProduct ? 'Редагувати товар' : 'Новий товар'}
        open={modalOpen}
        onCancel={closeModal}
        footer={null}
        width={560}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{ inStock: true, stock: 0 }}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            label="Назва"
            name="name"
            rules={[{ required: true, message: 'Введіть назву' }]}
          >
            <Input placeholder="Наприклад: Маріуполь" />
          </Form.Item>

          <Form.Item label="Опис" name="description">
            <Input.TextArea rows={3} placeholder="Короткий опис товару" />
          </Form.Item>

          <Form.Item
            label="Ціна (₴)"
            name="price"
            rules={[{ required: true, message: 'Введіть ціну' }]}
          >
            <InputNumber min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            label="Кількість (шт.)"
            name="stock"
            rules={[{ required: true, message: 'Введіть кількість' }]}
          >
            <InputNumber min={0} precision={0} style={{ width: '100%' }} placeholder="0" />
          </Form.Item>

          <Form.Item
            label="Категорія"
            name="categoryId"
            rules={[{ required: true, message: 'Оберіть категорію' }]}
          >
            <Select placeholder="Оберіть категорію">
              {categories.map((c) => (
                <Select.Option key={c.id} value={c.id}>{c.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="Колекція" name="collection">
            <Input placeholder="Наприклад: Міста-герої" />
          </Form.Item>

          <Form.Item label="Фото">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {pendingImages.map((img, i) => (
                <div key={i} style={{ position: 'relative' }}>
                  <img
                    src={img.medium}
                    alt=""
                    style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid #d9d9d9' }}
                  />
                  <Button
                    icon={<DeleteOutlined />}
                    size="small"
                    danger
                    shape="circle"
                    style={{ position: 'absolute', top: -8, right: -8 }}
                    onClick={() => handleRemoveImage(img, i)}
                  />
                </div>
              ))}
              <Upload
                accept="image/jpeg,image/png,image/webp"
                showUploadList={false}
                beforeUpload={handleUpload}
                multiple
              >
                <div style={{
                  width: 80, height: 80, border: '1px dashed #d9d9d9', borderRadius: 8,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: '#888', fontSize: 12,
                }}>
                  {uploading ? <LoadingOutlined /> : <PlusOutlined />}
                  <span style={{ marginTop: 4 }}>Додати</span>
                </div>
              </Upload>
            </div>
          </Form.Item>

          <Form.Item label="В наявності" name="inStock" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Button onClick={closeModal} style={{ marginRight: 8 }}>
              Скасувати
            </Button>
            <Button type="primary" htmlType="submit" loading={saving}>
              {editingProduct ? 'Зберегти' : 'Додати'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

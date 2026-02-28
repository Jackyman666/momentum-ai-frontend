'user client'

export default function ComponentThatThrowError() {
  throw new Error('组件错误测试')
  return <div>123</div>
}
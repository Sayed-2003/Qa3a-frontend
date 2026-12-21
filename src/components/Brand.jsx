import { Link } from 'react-router'

export function BrandName({ className = 'brand-name' }) {
  return <bdi className={className} lang="ar" dir="rtl">قَــاعَــةْ</bdi>
}

export default function Brand({ onClick }) {
  return (
    <Link to="/" className="brand" dir="ltr" onClick={onClick}>
      <img className="brand-mark" src="/favicon.svg" alt="" />
      <BrandName />
    </Link>
  )
}

import { Link } from 'react-router'

export default function Brand({ onClick }) {
  return (
    <Link to="/" className="brand" dir="ltr" onClick={onClick}>
      <img className="brand-mark" src="/favicon.svg" alt="" />
      <bdi className="brand-name" lang="ar" dir="rtl">قَــاعَــةْ</bdi>
    </Link>
  )
}

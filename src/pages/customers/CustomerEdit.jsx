import { Navigate, useParams } from 'react-router-dom';

export default function CustomerEdit() {
  const { id } = useParams();
  return <Navigate to={`/customers/${id}?edit=1`} replace />;
}

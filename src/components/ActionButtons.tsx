interface ActionButtonsProps {
  onEdit: () => void;
  onDelete: () => void;
  deleteLabel?: string;
}

export default function ActionButtons({
  onEdit,
  onDelete,
  deleteLabel = "Eliminar"
}: ActionButtonsProps) {
  return (
    <div className="item-actions">
      <button type="button" className="btn-edit" onClick={onEdit}>
        Editar
      </button>
      <button type="button" className="btn-delete" onClick={onDelete}>
        {deleteLabel}
      </button>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import { Dropdown, ProgressBar } from '../../components/ui';
import type { FolderSummary } from '../../types';
import { FolderIcon, folderColorStyle } from './folderStyle';

interface FolderCardProps {
  folder: FolderSummary;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
}

function describe(folder: FolderSummary): string {
  if (folder.total_tasks === 0) return 'Nenhuma tarefa';
  if (folder.pending_tasks === 0) return 'Tudo concluído';
  return `${folder.pending_tasks} pendente${folder.pending_tasks > 1 ? 's' : ''}`;
}

export function FolderCard({ folder, index, onEdit, onDelete }: FolderCardProps) {
  const done = folder.total_tasks - folder.pending_tasks;
  const pct = folder.total_tasks ? (done / folder.total_tasks) * 100 : 0;

  return (
    <article className="folder-card animate-in" style={{ ...folderColorStyle(folder.color), ['--i' as string]: index }}>
      <Link to={`/pastas/${folder.id}`} className="folder-card-link">
        <FolderIcon icon={folder.icon} color={folder.color} />
        <h3 className="folder-card-name">{folder.name}</h3>
        <p className="folder-card-meta">{describe(folder)}</p>
        {folder.total_tasks > 0 && <ProgressBar value={pct} color={folder.color} label={`Progresso de ${folder.name}`} />}
      </Link>
      <div className="folder-card-menu">
        <Dropdown
          label={`Opções da pasta ${folder.name}`}
          items={[
            { label: 'Editar', icon: <Pencil size={16} />, onSelect: onEdit },
            { label: 'Excluir', icon: <Trash2 size={16} />, danger: true, onSelect: onDelete },
          ]}
        />
      </div>
    </article>
  );
}

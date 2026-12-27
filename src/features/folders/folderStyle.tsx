import type { CSSProperties } from 'react';
import {
  Baby, BookOpen, Briefcase, Camera, Car, Code, Coffee, Dumbbell, Folder, Gamepad2, GraduationCap, Heart, House,
  Leaf, Lightbulb, Music, Palette, PawPrint, Plane, ShoppingCart, Sparkles, Star, Target, User, Utensils, Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { FolderInput } from '../../types';

export interface FolderIconOption {
  key: string;
  label: string;
  Icon: LucideIcon;
}

export const FOLDER_ICONS: FolderIconOption[] = [
  { key: 'folder', label: 'Pasta', Icon: Folder },
  { key: 'house', label: 'Casa', Icon: House },
  { key: 'graduation-cap', label: 'Faculdade', Icon: GraduationCap },
  { key: 'book-open', label: 'Estudos', Icon: BookOpen },
  { key: 'briefcase', label: 'Trabalho', Icon: Briefcase },
  { key: 'user', label: 'Pessoal', Icon: User },
  { key: 'target', label: 'Metas', Icon: Target },
  { key: 'lightbulb', label: 'Ideias', Icon: Lightbulb },
  { key: 'code', label: 'Código', Icon: Code },
  { key: 'heart', label: 'Saúde', Icon: Heart },
  { key: 'dumbbell', label: 'Treino', Icon: Dumbbell },
  { key: 'wallet', label: 'Finanças', Icon: Wallet },
  { key: 'shopping-cart', label: 'Compras', Icon: ShoppingCart },
  { key: 'utensils', label: 'Comida', Icon: Utensils },
  { key: 'coffee', label: 'Café', Icon: Coffee },
  { key: 'plane', label: 'Viagem', Icon: Plane },
  { key: 'car', label: 'Carro', Icon: Car },
  { key: 'palette', label: 'Arte', Icon: Palette },
  { key: 'music', label: 'Música', Icon: Music },
  { key: 'camera', label: 'Fotos', Icon: Camera },
  { key: 'gamepad-2', label: 'Jogos', Icon: Gamepad2 },
  { key: 'paw-print', label: 'Pets', Icon: PawPrint },
  { key: 'baby', label: 'Família', Icon: Baby },
  { key: 'leaf', label: 'Natureza', Icon: Leaf },
  { key: 'star', label: 'Favoritos', Icon: Star },
  { key: 'sparkles', label: 'Outros', Icon: Sparkles },
];

const iconMap = new Map(FOLDER_ICONS.map((o) => [o.key, o.Icon]));

export function getFolderIcon(key: string): LucideIcon {
  return iconMap.get(key) ?? Folder;
}

export const FOLDER_COLORS = [
  '#7c5cff', // roxo
  '#b9a6ff', // lilás
  '#e879f9', // orquídea
  '#f472b6', // rosa
  '#ff6b8b', // coral
  '#fb923c', // laranja
  '#ffc861', // amarelo
  '#4fd1a5', // menta
  '#38bdf8', // azul
  '#818cf8', // índigo
];

export const DEFAULT_FOLDER: FolderInput = { name: '', color: FOLDER_COLORS[0], icon: 'folder' };

export const FOLDER_SUGGESTIONS: FolderInput[] = [
  { name: 'Casa', icon: 'house', color: '#b9a6ff' },
  { name: 'Faculdade', icon: 'graduation-cap', color: '#38bdf8' },
  { name: 'Estudos', icon: 'book-open', color: '#4fd1a5' },
  { name: 'Projetos', icon: 'briefcase', color: '#fb923c' },
  { name: 'Pessoal', icon: 'user', color: '#e879f9' },
];

/** Disponibiliza a cor da pasta como variável CSS (--folder-color) */
export function folderColorStyle(color: string): CSSProperties {
  return { '--folder-color': color } as CSSProperties;
}

export function FolderIcon({ icon, color, size = 'md' }: { icon: string; color: string; size?: 'sm' | 'md' | 'lg' }) {
  const Icon = getFolderIcon(icon);
  const px = size === 'lg' ? 30 : size === 'sm' ? 18 : 24;
  return (
    <span className={`folder-icon folder-icon-${size}`} style={folderColorStyle(color)} aria-hidden="true">
      <Icon size={px} strokeWidth={1.9} />
    </span>
  );
}

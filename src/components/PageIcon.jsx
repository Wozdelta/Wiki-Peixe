import {
    Anchor,
    BookOpen,
    Calculator,
    Calendar,
    Compass,
    Crown,
    Dumbbell,
    FileText,
    Fish,
    Flame,
    Gem,
    Gift,
    HelpCircle,
    Home,
    Info,
    Layers,
    Map,
    Megaphone,
    Newspaper,
    Sparkles,
    Star,
    Terminal,
    Trophy,
    Users,
} from 'lucide-react';

// Ícones que podem ser escolhidos para uma aba no Editor de Dados (campo "Ícone" de Páginas)
export const PAGE_ICONS = {
    Anchor,
    BookOpen,
    Calculator,
    Calendar,
    Compass,
    Crown,
    Dumbbell,
    FileText,
    Fish,
    Flame,
    Gem,
    Gift,
    HelpCircle,
    Home,
    Info,
    Layers,
    Map,
    Megaphone,
    Newspaper,
    Sparkles,
    Star,
    Terminal,
    Trophy,
    Users,
};

export function PageIcon({ name, className = '' }) {
    const Icon = PAGE_ICONS[name] || FileText;
    return <Icon className={className} aria-hidden="true" />;
}

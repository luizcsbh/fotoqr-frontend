import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { QrCode, Camera, LogOut, Menu, X, PlusCircle, LayoutDashboard, ShieldCheck, User as UserIcon, Sparkles, Users, Bell, BarChart3 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../UI/Button';
import { isSuperAdmin } from '../../utils/roles';
import { notificationQueryKey, notificationService } from '../../services/notification.service';

export const Header: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const avatarUrl = user?.avatar_url && !avatarLoadError ? user.avatar_url : '';
  const queryKey = notificationQueryKey(user?.id);

  const { data: notificationData } = useQuery({
    queryKey,
    queryFn: () => notificationService.list(),
    enabled: isAuthenticated && Boolean(user?.id),
    refetchInterval: 5 * 60 * 1000,
  });
  const notifications = notificationData?.items ?? [];
  const unreadCount = notificationData?.unreadCount ?? 0;

  const markNotificationRead = useMutation({
    mutationFn: (id: number) => notificationService.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: () => toast.error('Não foi possível marcar a notificação como lida.'),
  });
  const markAllNotificationsRead = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: () => toast.error('Não foi possível marcar as notificações como lidas.'),
  });

  useEffect(() => {
    setAvatarLoadError(false);
  }, [user?.avatar_url]);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;
  const showAdmin = isSuperAdmin(user);
  const showCompanyTeam =
    user?.accountType === 'company' &&
    user.plan !== undefined &&
    (user.plan.maxMembers === null || user.plan.maxMembers > 1);
  const showCompanyMetrics = Boolean(
    user?.accountType === 'company' &&
    user.plan?.features.reports &&
    ['owner', 'admin'].includes(user.organization?.memberRole ?? '')
  );
  const isAdminActive = location.pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Logo */}
          <Link
            to={isAuthenticated ? '/dashboard' : '/'}
            className="flex items-center gap-2.5 group focus:outline-hidden"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-emerald-400 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              <div className="relative">
                <Camera className="w-5 h-5 text-white" />
                <QrCode className="w-3 h-3 text-white absolute -bottom-1 -right-1 bg-brand-700 rounded-xs p-0.5" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight text-slate-900 group-hover:text-brand-600 transition-colors">
                Foto<span className="text-brand-600">QR</span>Eventos
              </span>
              <span className="text-[10px] text-slate-400 font-medium -mt-1 hidden sm:block">
                Compartilhamento via QR Code
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-4 whitespace-nowrap">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    isActive('/dashboard')
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Meus Eventos</span>
                </Link>

                {showCompanyMetrics && (
                  <Link
                    to="/dashboard/metricas"
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                      isActive('/dashboard/metricas') || isActive('/dashboard/mala-direta')
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Métricas</span>
                  </Link>
                )}

                <Link
                  to="/dashboard/criar-evento"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive('/dashboard/criar-evento')
                      ? 'bg-brand-600 text-white'
                      : 'bg-brand-50 text-brand-700 hover:bg-brand-100 border border-brand-200/60'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Novo Evento</span>
                </Link>

                {showAdmin && (
                  <Link
                    to="/admin/auditoria"
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                      isAdminActive
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Administração</span>
                  </Link>
                )}

                <Link
                  to="/profile"
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    isActive('/profile')
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <UserIcon className="w-4 h-4" />
                  <span>Meu perfil</span>
                </Link>

                {showCompanyTeam && (
                  <Link
                    to="/dashboard/equipe"
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                      isActive('/dashboard/equipe')
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Equipe</span>
                  </Link>
                )}

                <Link
                  to="/planos"
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    isActive('/planos')
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Planos</span>
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen((open) => !open)}
                    className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    aria-label="Notificações"
                  >
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-black text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notificationsOpen && (
                    // whitespace-normal: o <nav> usa whitespace-nowrap para os links, e sem isto o painel
                    // herda o nowrap e as mensagens viram uma linha só, com rolagem lateral
                    <div className="absolute right-0 top-12 w-[28rem] max-w-[calc(100vw-2rem)] overflow-hidden whitespace-normal rounded-2xl border border-slate-200 bg-white shadow-2xl">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-slate-100 px-4 py-3">
                        <p className="text-sm font-bold text-slate-900">Notificações</p>
                        <div className="flex items-center gap-3">
                          <Link
                            to="/notificacoes"
                            onClick={() => setNotificationsOpen(false)}
                            className="text-xs font-bold text-brand-700 hover:text-brand-800"
                          >
                            Ver todas
                          </Link>
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              disabled={markAllNotificationsRead.isPending}
                              onClick={() => markAllNotificationsRead.mutate()}
                              className="text-xs font-bold text-slate-600 hover:text-slate-900 disabled:opacity-50"
                            >
                              Marcar todas como lidas
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="max-h-[calc(100vh-10rem)] overflow-x-hidden overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-sm text-slate-500">Nenhuma notificação.</p>
                        ) : notifications.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              if (!item.readAt) markNotificationRead.mutate(item.id);
                              navigate('/notificacoes', { state: { notificationId: item.id } });
                              setNotificationsOpen(false);
                            }}
                            className={`block w-full min-w-0 border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50 ${
                              item.readAt ? 'opacity-70' : ''
                            }`}
                          >
                            <span className={`mb-1 block text-[10px] font-black uppercase tracking-wider ${
                              item.level === 'critical' ? 'text-red-600'
                                : item.level === 'warning' ? 'text-amber-600'
                                  : 'text-brand-700'
                            }`}>
                              {item.level === 'critical' ? 'Crítico' : item.level === 'warning' ? 'Atenção' : 'Aviso'}
                            </span>
                            <span className="block break-words text-sm font-bold text-slate-900 [overflow-wrap:anywhere]">{item.title}</span>
                            <span className="mt-1 block break-words text-xs leading-5 text-slate-600 [overflow-wrap:anywhere]">{item.message}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-6 w-px bg-slate-200 mx-2" />

                {/* User menu */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2.5 py-1 px-2.5 rounded-full bg-slate-50 border border-slate-200/60">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={user?.name || 'Avatar'}
                        className="w-7 h-7 rounded-full object-cover border border-brand-500/30"
                        onError={() => setAvatarLoadError(true)}
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold">
                        {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon className="w-3.5 h-3.5" />}
                      </div>
                    )}
                    <span className="text-xs font-medium text-slate-700 max-w-[120px] truncate">
                      {user?.name || user?.email}
                    </span>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    leftIcon={<LogOut className="w-4 h-4" />}
                    title="Desconectar"
                    className="text-slate-500 hover:text-red-600 hover:bg-red-50"
                  >
                    Sair
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/planos"
                  className={`text-sm font-semibold transition-colors ${
                    isActive('/planos') ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Preços
                </Link>
                <Link to="/login?mode=login">
                  <Button variant="ghost" size="md">
                    Entrar
                  </Button>
                </Link>
                <Link to="/login?mode=register">
                  <Button variant="primary" size="md" leftIcon={<PlusCircle className="w-4 h-4" />}>
                    Criar Álbum
                  </Button>
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile menu button */}
          <div className="flex lg:hidden items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold min-h-9 px-3 py-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-hidden"
              aria-label="Abrir menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              <span>{mobileMenuOpen ? 'Fechar' : 'Menu'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-100 bg-white/95 backdrop-blur-md px-4 pt-3 pb-5 space-y-3 animate-in slide-in-from-top-4 duration-200 shadow-xl">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-xl">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user?.name || 'Avatar'}
                    className="w-9 h-9 rounded-full object-cover"
                    onError={() => setAvatarLoadError(true)}
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
                    {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon className="w-5 h-5" />}
                  </div>
                )}
                <div className="overflow-hidden">
                  <div className="text-sm font-semibold text-slate-800 truncate">
                    {user?.name}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {user?.email}
                  </div>
                </div>
              </div>

              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  isActive('/dashboard')
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <LayoutDashboard className="w-5 h-5" />
                Meus Eventos
              </Link>

              {showCompanyMetrics && (
                <Link
                  to="/dashboard/metricas"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    isActive('/dashboard/metricas') || isActive('/dashboard/mala-direta')
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <BarChart3 className="w-5 h-5" />
                  Métricas empresariais
                </Link>
              )}

              <Link
                to="/dashboard/criar-evento"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  isActive('/dashboard/criar-evento')
                    ? 'bg-brand-50 text-brand-700 font-bold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <PlusCircle className="w-5 h-5 text-brand-600" />
                Criar Novo Evento
              </Link>

              {showAdmin && (
                <>
                  <Link
                    to="/admin/auditoria"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      isActive('/admin/auditoria')
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <ShieldCheck className="w-5 h-5" />
                    Auditoria
                  </Link>
                  <Link
                    to="/admin/usuarios"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      isActive('/admin/usuarios')
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <UserIcon className="w-5 h-5" />
                    Gestão de usuários
                  </Link>
                </>
              )}

              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  isActive('/profile')
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <UserIcon className="w-5 h-5" />
                Meu perfil
              </Link>

              {showCompanyTeam && (
                <Link
                  to="/dashboard/equipe"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    isActive('/dashboard/equipe')
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Users className="w-5 h-5" />
                  Equipe da empresa
                </Link>
              )}

              <Link
                to="/planos"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  isActive('/planos')
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Sparkles className="w-5 h-5" />
                Planos
              </Link>

              <Link
                to="/notificacoes"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  isActive('/notificacoes')
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Bell className="w-5 h-5" />
                  Notificações
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 text-left transition-colors"
              >
                <LogOut className="w-5 h-5" />
                Sair da conta
              </button>
            </>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link to="/planos" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-center">
                  Ver preços e planos
                </Button>
              </Link>
              <Link to="/login?mode=login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" className="w-full justify-center">
                  Entrar
                </Button>
              </Link>
              <Link to="/login?mode=register" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" className="w-full justify-center">
                  Criar conta
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

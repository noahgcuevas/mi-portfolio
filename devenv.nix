{ pkgs, ... }:
{
  packages = [ pkgs.nodePackages.live-server ];

  enterShell = ''
    echo "Portfolio dev server"
    echo "  server        -> live-server en :8080"
    echo "  python3 scripts/check.py -> valida el contenido"
    echo ""
  '';

  scripts.server.exec = "live-server --port=8080 --no-browser";
}

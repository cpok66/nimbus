Unicode true
SetCompressor /SOLID lzma
Name "Nimbus"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Nimbus"
Icon "${ICO}"
UninstallIcon "${ICO}"
!include LogicLib.nsh
!define UK "Software\Microsoft\Windows\CurrentVersion\Uninstall\Nimbus"
LoadLanguageFile "${NSISDIR}\Contrib\Language files\Russian.nlf"
VIProductVersion "1.4.0.0"
VIAddVersionKey "ProductName" "Nimbus"
VIAddVersionKey "FileDescription" "Nimbus Setup"
VIAddVersionKey "FileVersion" "1.4.0"
VIAddVersionKey "LegalCopyright" "cpok66"
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
AutoCloseWindow true
!macro CheckOpen
  retry:
  ${If} ${FileExists} "$INSTDIR\Nimbus.exe"
    ClearErrors
    FileOpen $0 "$INSTDIR\Nimbus.exe" a
    ${If} ${Errors}
      MessageBox MB_RETRYCANCEL "Закрой Nimbus и нажми «Повтор»." IDRETRY retry
      Abort
    ${EndIf}
    FileClose $0
  ${EndIf}
!macroend
Section
  !insertmacro CheckOpen
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Nimbus.lnk" "$INSTDIR\Nimbus.exe"
  CreateShortcut "$SMPROGRAMS\Nimbus.lnk" "$INSTDIR\Nimbus.exe"
  WriteRegStr HKCU "${UK}" "DisplayName" "Nimbus"
  WriteRegStr HKCU "${UK}" "DisplayVersion" "1.4.0"
  WriteRegStr HKCU "${UK}" "DisplayIcon" "$INSTDIR\Nimbus.exe"
  WriteRegStr HKCU "${UK}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UK}" "NoModify" 1
  WriteRegDWORD HKCU "${UK}" "NoRepair" 1
SectionEnd
Function .onInstSuccess
  IfSilent +2
  Exec '"$INSTDIR\Nimbus.exe"'
FunctionEnd
Section "Uninstall"
  !insertmacro CheckOpen
  Delete "$DESKTOP\Nimbus.lnk"
  Delete "$SMPROGRAMS\Nimbus.lnk"
  DeleteRegKey HKCU "${UK}"
  ; удаляются только файлы самого приложения
  !include "${LIST}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd

Set WshShell = WScript.CreateObject("WScript.Shell")

DesktopPath = WshShell.SpecialFolders("Desktop")
ScriptDir = WScript.ScriptFullName
Set fso = CreateObject("Scripting.FileSystemObject")
ProjectDir = fso.GetParentFolderName(fso.GetParentFolderName(ScriptDir))
BatPath = ProjectDir & "\scripts\start.bat"

Set Shortcut = WshShell.CreateShortcut(DesktopPath & "\ACM-KB.lnk")
Shortcut.TargetPath = BatPath
Shortcut.WorkingDirectory = ProjectDir
Shortcut.Description = "ACM Knowledge Base - One Click Start"
Shortcut.IconLocation = "shell32.dll,13"
Shortcut.WindowStyle = 7
Shortcut.Save()

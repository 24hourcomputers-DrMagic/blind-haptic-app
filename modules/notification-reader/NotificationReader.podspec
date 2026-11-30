Pod::Spec.new do |s|
  s.name           = 'NotificationReader'
  s.version        = '1.0.0'
  s.summary        = 'Incoming message reader stub. iOS cannot access SMS.'
  s.description    = 'Reports unsupported on iOS. Android implements NotificationListenerService.'
  s.author         = '24hourcomputers-DrMagic'
  s.homepage       = 'https://github.com/24hourcomputers-DrMagic/blind-haptic-app'
  s.license        = 'MIT'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => 'https://github.com/24hourcomputers-DrMagic/blind-haptic-app.git' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.{h,m,mm,swift}'
end

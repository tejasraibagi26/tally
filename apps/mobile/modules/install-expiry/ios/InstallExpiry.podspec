Pod::Spec.new do |s|
  s.name           = 'InstallExpiry'
  s.version        = '1.0.0'
  s.summary        = 'Reads when the sideloaded build stops opening, and reminds before then.'
  s.author         = ''
  s.homepage       = 'https://github.com/'
  s.license        = 'MIT'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
